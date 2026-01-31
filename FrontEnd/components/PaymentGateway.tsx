import React, { useRef, useState } from 'react';
import { StyleSheet, View, ActivityIndicator, Modal, TouchableOpacity, Text, SafeAreaView, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { PayUParams, verifyPayUFailure, verifyPayUSuccess } from '../services/walletService';

interface PaymentGatewayProps {
    isVisible: boolean;
    paymentParams: PayUParams | null;
    onClose: () => void;
    onSuccess: (data: any) => void;
    onFailure: (data: any) => void;
}

const PaymentGateway: React.FC<PaymentGatewayProps> = ({
    isVisible,
    paymentParams,
    onClose,
    onSuccess,
    onFailure
}) => {
    const [isLoading, setIsLoading] = useState(true);
    const webViewRef = useRef<WebView>(null);

    console.log('🖼️ [PaymentGateway] Rendered. Visible:', isVisible, 'Params:', paymentParams ? 'Yes' : 'No');



    // URL to submit form to (PayU Test Environment)
    // For Production, change to: https://secure.payu.in/_payment
    const ACTION_URL = "https://test.payu.in/_payment";

    // Load the HTML Template (Matching pay.html provided by user)
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>Redirecting to PayU</title>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <script>
        function submitPayU(data) {
            if (!data) return;
            
            // Helper to set value safely
            const setVal = (name, val) => {
                const el = document.getElementsByName(name)[0];
                if (el) el.value = val;
            };

            setVal('key', data.key || '');
            setVal('txnid', data.txnid || '');
            setVal('amount', data.amount || '');
            setVal('productinfo', data.productinfo || '');
            setVal('firstname', data.firstname || '');
            setVal('email', data.email || '');
            setVal('udf1', data.udf1 || '');
            setVal('surl', data.surl || '');
            setVal('furl', data.furl || '');
            setVal('hash', data.hash || '');
            
            if(data.phone) {
                var phoneInput = document.createElement('input');
                phoneInput.type = 'hidden';
                phoneInput.name = 'phone';
                phoneInput.value = data.phone;
                document.forms[0].appendChild(phoneInput);
            }

            document.forms[0].submit();
        }
    </script>
</head>
<body>
    <form method="post" action="https://test.payu.in/_payment">
        <input type="hidden" name="key">
        <input type="hidden" name="txnid">
        <input type="hidden" name="amount">
        <input type="hidden" name="productinfo">
        <input type="hidden" name="firstname">
        <input type="hidden" name="email">
        <input type="hidden" name="udf1">
        <input type="hidden" name="surl">
        <input type="hidden" name="furl">
        <input type="hidden" name="hash">
        
        <noscript>
            <button type="submit">Pay Now</button>
        </noscript>
    </form>

    <p style="text-align:center; margin-top:20px; color:#666; font-family:sans-serif;">Redirecting to PayU payment gateway...</p>
</body>
</html>
    `;

    // Inject parameters into the HTML page once loaded
    // Inject parameters into the HTML page once loaded
    // AND Intercept the result form submission
    // Script to run BEFORE content loads (solving the body.onload race condition)
    const beforeLoadScript = `
      (function() {
        var LOG_PREFIX = '[PayU Interceptor] ';
        
        function log(msg) {
           console.log(LOG_PREFIX + msg);
           if (window.ReactNativeWebView) {
             window.ReactNativeWebView.postMessage(JSON.stringify({type: 'LOG', message: msg}));
           }
        }

        // Define interceptor immediately
        window.interceptPayUResult = function(form) {
            if (!form) return false;
            var action = form.getAttribute('action') || '';
            log('Checking form action: ' + action);
            
            // Match our backend success/failure endpoints
            if (action.includes('/payu/success') || action.includes('/payu/failure')) {
                log('🎯 MATCHED PayU Callback Endpoint!');
                var formData = {};
                for(var i=0; i<form.elements.length; i++) {
                    var el = form.elements[i];
                    if(el.name) formData[el.name] = el.value;
                }
                
                var type = action.includes('/payu/success') ? 'PAYU_SUCCESS' : 'PAYU_FAILURE';
                // Send to React Native
                if (window.ReactNativeWebView) {
                    window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, data: formData }));
                    log('🚀 Sent payload to RN');
                } else {
                    log('❌ Fatal: ReactNativeWebView not available');
                }
                return true; // Stop native submit
            }
            return false;
        };

        // Override submit to catch explicit calls
        var originalSubmit = HTMLFormElement.prototype.submit;
        HTMLFormElement.prototype.submit = function() {
            log('HTMLFormElement.submit called');
            if (window.interceptPayUResult(this)) {
                log('🛑 Intercepted submit() call');
                return; // Intercepted
            }
            return originalSubmit.apply(this, arguments);
        };
        
        // Listen for standard submit events
        document.addEventListener('submit', function(e) {
            log('submit event detected');
            if (window.interceptPayUResult(e.target)) {
                log('🛑 Intercepted submit event');
                e.preventDefault();
            }
        }, true);
        
        log('Interceptor initialized');
      })();
      true;
    `;

    // Sanitize Params for Physical Devices & Emulators
    // localhost will FAIL on Android/iOS devices. We must replace it with the machine's IP.
    const processedParams = React.useMemo(() => {
        if (!paymentParams) return null;
        const p = { ...paymentParams };

        let host = '10.0.2.2'; // Default fallback for Android Emulator

        // Attempt to find actual Host IP
        const debuggerHost = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost;
        if (debuggerHost) {
            host = debuggerHost.split(':')[0];
        }

        console.log("🔧 [PaymentGateway] Resolved Host IP:", host);

        const replaceLocalhost = (url: string | undefined) => {
            if (!url) return '';
            return url.replace('localhost', host).replace('127.0.0.1', host);
        };

        if (p.surl) p.surl = replaceLocalhost(p.surl);
        if (p.furl) p.furl = replaceLocalhost(p.furl);

        console.log("🔄 [PaymentGateway] Sanitized Params:", {
            originalSurl: paymentParams.surl,
            newSurl: p.surl
        });

        return p;
    }, [paymentParams]);

    if (!paymentParams) {
        if (isVisible) console.warn('⚠️ [PaymentGateway] Visible but no params!');
        return null;
    }

    // Script to run AFTER content loads (Initial Form Auto-fill)
    const injectionScript = `
      (function() {
        setTimeout(function() {
            try {
                // If we are on the initial interim page, fill and submit
                var data = ${JSON.stringify(processedParams)};
                // We check for our specific initiate form by key or existing submitPayU function
                if(window.submitPayU && data) {
                    console.log("Auto-submitting initial payment form");
                    window.submitPayU(data);
                } 
                // Fallback: If we land on the result page and the beforeLoadScript missed it, check now
                else {
                   var forms = document.forms;
                   for (var i = 0; i < forms.length; i++) {
                       window.interceptPayUResult(forms[i]);
                   }
                }
            } catch(e) {
                window.ReactNativeWebView.postMessage(JSON.stringify({type: 'LOG', message: e.toString()}));
            }
        }, 500);
      })();
      true;
    `;

    const handleNavigationStateChange = (navState: any) => {
        const { url } = navState;
        console.log("WebView URL Change:", url);

        // Check for Success URL
        if (url.includes("/payu/success") || url === paymentParams.surl) {
            onSuccess(navState);
            onClose();
            return;
        }

        // Check for Failure URL
        if (url.includes("/payu/failure") || url === paymentParams.furl) {
            onFailure(navState);
            onClose();
            return;
        }
    };

    return (
        <Modal visible={isVisible} animationType="slide" onRequestClose={onClose}>
            <SafeAreaView style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Secure Payment</Text>
                    <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                        <Ionicons name="close" size={24} color="#000" />
                    </TouchableOpacity>
                </View>

                {/* WebView */}
                <View style={styles.webViewContainer}>
                    <WebView
                        ref={webViewRef}
                        originWhitelist={['*']}
                        source={{ html: htmlContent }}
                        injectedJavaScript={injectionScript}
                        injectedJavaScriptBeforeContentLoaded={beforeLoadScript}
                        onMessage={async (event) => {
                            try {
                                const msg = JSON.parse(event.nativeEvent.data);
                                console.log("📩 [PaymentGateway] Message from WebView:", msg.type);

                                if (msg.type === 'LOG') {
                                    console.log("📜 [WebView Log]", msg.message);
                                } else if (msg.type === 'PAYU_SUCCESS') {
                                    setIsLoading(true);
                                    // Manually send data to backend via App API path (handles localhost correctly)
                                    try {
                                        console.log("🚀 Verifying Success with Backend...");
                                        await verifyPayUSuccess(msg.data);
                                        console.log("✅ Backend Verified Success!");
                                        onSuccess(msg.data);
                                    } catch (err) {
                                        console.error("❌ Backend Verification Failed:", err);
                                        // Still trigger success if only verification failed? 
                                        // Or treat as failure? Best to treat as failure if backend didn't update.
                                        // But for user experience, if money is deducted, we might show success + warning.
                                        // Let's error for now so they contact support.
                                        onFailure({ ...msg.data, error_Message: "Verification Failed" });
                                    } finally {
                                        setIsLoading(false);
                                        onClose();
                                    }
                                } else if (msg.type === 'PAYU_FAILURE') {
                                    setIsLoading(true);
                                    try {
                                        await verifyPayUFailure(msg.data);
                                    } catch (err) { console.error(err); }
                                    setIsLoading(false);
                                    onFailure(msg.data);
                                    onClose();
                                }
                            } catch (e) {
                                console.error("Error parsing WebView message:", e);
                            }
                        }}
                        onLoadStart={() => setIsLoading(true)}
                        onLoadEnd={() => setIsLoading(false)}
                        onNavigationStateChange={handleNavigationStateChange}
                        javaScriptEnabled={true}
                        domStorageEnabled={true}
                        style={{ flex: 1 }} // Ensure WebView takes remaining space
                    />

                    {/* Loading Overlay */}
                    {isLoading && (
                        <View style={styles.loadingOverlay}>
                            <ActivityIndicator size="large" color="#c6040a" />
                            <Text style={styles.loadingText}>Processing...</Text>
                        </View>
                    )}
                </View>
            </SafeAreaView>
        </Modal>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: '#fff',
        zIndex: 1,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    closeButton: {
        padding: 4,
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

export default PaymentGateway;
