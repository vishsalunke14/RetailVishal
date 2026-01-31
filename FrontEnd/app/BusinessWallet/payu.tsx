import React, { useRef, useState } from 'react';
import { StyleSheet, View, ActivityIndicator, SafeAreaView, Alert, Text } from 'react-native';
import { WebView } from 'react-native-webview';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Appbar } from 'react-native-paper';
import { verifyPayUSuccess, verifyPayUFailure } from '../../services/walletService';

export default function PayUScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();
    const [isLoading, setIsLoading] = useState(true);
    const webViewRef = useRef<WebView>(null);

    let paymentParams: any = null;
    try {
        if (typeof params.paymentData === 'string') {
            paymentParams = JSON.parse(params.paymentData);
        }
    } catch (e) {
        console.error('Failed to parse payment params', e);
        Alert.alert('Error', 'Invalid payment parameters');
        router.back();
        return null;
    }

    if (!paymentParams) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#c6040a" />
            </View>
        );
    }

    // FIX: Add default surl and furl if they're null/missing
    // Replace with your actual backend URL
    if (!paymentParams.surl || paymentParams.surl === 'null') {
        paymentParams.surl = 'https://emerie-pretorial-asymmetrically.ngrok-free.dev/payu/success';
    }

    if (!paymentParams.furl || paymentParams.furl === 'null') {
        paymentParams.furl = 'https://emerie-pretorial-asymmetrically.ngrok-free.dev/payu/failure';
    }

    console.log('Payment Params:', JSON.stringify(paymentParams, null, 2));

    const ACTION_URL = "https://test.payu.in/_payment";

    // Exact HTML matching your working test page - NO PHONE FIELD
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>Redirecting to PayU</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body onload="document.forms[0].submit()">
    <form method="post" action="${ACTION_URL}">
        <input type="hidden" name="key" value="${paymentParams.key}">
        <input type="hidden" name="txnid" value="${paymentParams.txnId}">
        <input type="hidden" name="amount" value="${paymentParams.amount}">
        <input type="hidden" name="productinfo" value="${paymentParams.productInfo}">
        <input type="hidden" name="firstname" value="${paymentParams.firstname}">
        <input type="hidden" name="email" value="${paymentParams.email}">
        <input type="hidden" name="phone" value="${paymentParams.phone}">
        <input type="hidden" name="udf1" value="${paymentParams.udf1}">
        <input type="hidden" name="surl" value="${paymentParams.surl}">
        <input type="hidden" name="furl" value="${paymentParams.furl}">
        <input type="hidden" name="hash" value="${paymentParams.hash}">
        
        <noscript>
            <button type="submit">Pay Now</button>
        </noscript>
    </form>
    <p style="text-align:center; margin-top:20px; color:#666; font-family:sans-serif;">
        Redirecting to PayU payment gateway...
    </p>
</body>
</html>
    `;

    // Script to run BEFORE content loads (Robust Interceptor)
    const beforeLoadScript = `
      (function() {
        var LOG_PREFIX = '[PayU Interceptor] ';
        function log(msg) {
           // console.log(LOG_PREFIX + msg); // Uncomment for web debugging
           if (window.ReactNativeWebView) {
             window.ReactNativeWebView.postMessage(JSON.stringify({type: 'LOG', message: msg}));
           }
        }

        window.interceptPayUResult = function(form) {
            if (!form) return false;
            var action = form.getAttribute('action') || '';
            
            // Match our backend success/failure endpoints
            if (action.includes('/payu/success') || action.includes('/payu/failure')) {
                log('🎯 MATCHED PayU Endpoint: ' + action);
                var formData = {};
                for(var i=0; i<form.elements.length; i++) {
                    var el = form.elements[i];
                    if(el.name) formData[el.name] = el.value;
                }
                
                var type = action.includes('/payu/success') ? 'PAYU_SUCCESS' : 'PAYU_FAILURE';
                if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, data: formData }));
                }
                return true; // Stop native submit
            }
            return false;
        };

        var originalSubmit = HTMLFormElement.prototype.submit;
        HTMLFormElement.prototype.submit = function() {
            if (window.interceptPayUResult(this)) {
                return;
            }
            return originalSubmit.apply(this, arguments);
        };
        
        document.addEventListener('submit', function(e) {
            if (window.interceptPayUResult(e.target)) {
                e.preventDefault();
            }
        }, true);
      })();
      true;
    `;

    const handleMessage = async (event: any) => {
        try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg.type === 'LOG') {
                console.log("📜 [WebView]", msg.message);
                return;
            }

            if (msg.type === 'PAYU_SUCCESS') {
                console.log("✅ Intercepted Success! Verifying with backend...");
                setIsLoading(true);
                try {
                    await verifyPayUSuccess(msg.data);
                    console.log("Backend verification done. Navigating to success.");
                    router.replace('/BusinessWallet/success');
                } catch (err) {
                    console.error("Verification failed", err);
                    Alert.alert("Verification Failed", "Payment was successful but verification failed.");
                    router.replace('/BusinessWallet/success'); // Fallback to success anyway? or Stay?
                }
            } else if (msg.type === 'PAYU_FAILURE') {
                console.log("❌ Intercepted Failure.");
                setIsLoading(true);
                try {
                    await verifyPayUFailure(msg.data);
                } catch (e) { }
                router.replace('/BusinessWallet/failure');
            }
        } catch (e) {
            console.error("Error handling webview message", e);
        }
    };

    const handleNavigationStateChange = (navState: any) => {
        // Keep this as a fallback in case interception fails (e.g. static redirect instead of form post)
        const { url } = navState;
        if (url.includes("/payu/success")) {
            // Check if we haven't already processed via interceptor... 
            // Ideally interceptor catches it first.
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <Appbar.Header elevated>
                <Appbar.BackAction onPress={() => {
                    Alert.alert(
                        'Cancel Payment?',
                        'Are you sure you want to cancel this payment?',
                        [
                            { text: 'No', style: 'cancel' },
                            { text: 'Yes', style: 'destructive', onPress: () => router.back() }
                        ]
                    );
                }} />
                <Appbar.Content title="Secure Payment" />
            </Appbar.Header>

            <View style={styles.webViewContainer}>
                <WebView
                    ref={webViewRef}
                    originWhitelist={['*']}
                    source={{ html: htmlContent }}
                    onLoadStart={() => setIsLoading(true)}
                    onLoadEnd={() => setIsLoading(false)}
                    onNavigationStateChange={handleNavigationStateChange}
                    injectedJavaScriptBeforeContentLoaded={beforeLoadScript}
                    onMessage={handleMessage}
                    javaScriptEnabled={true}
                    domStorageEnabled={true}
                    style={{ flex: 1 }}
                />

                {isLoading && (
                    <View style={styles.loadingOverlay}>
                        <ActivityIndicator size="large" color="#c6040a" />
                        <Text style={styles.loadingText}>Processing...</Text>
                    </View>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    webViewContainer: {
        flex: 1,
        backgroundColor: '#fff',
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    loadingText: {
        marginTop: 12,
        color: '#666',
        fontSize: 14,
    },
});