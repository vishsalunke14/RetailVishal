import * as React from "react";
import { StyleSheet, View, Text, ScrollView, TextInput, TouchableOpacity, Alert, Image, Dimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, router } from "expo-router";
import Constants from "expo-constants";
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from "@expo/vector-icons";
import { getUserData, authenticatedFetch, UserData, storeUserData } from "../../utils/auth";
import ProtectedRoute from "../../components/Auth/ProtectedRoute";
import ProfileCardSlider from "./Components/ProfileCardSlider";
import LoadingSpinner from "../../components/App_Components/LoadingSpinner";
import { BASE_URL } from "../../config/api";
import { useAppAlert } from "../../components/App_Components/AppAlertProvider";

const getApiBase = () => {
  return `${BASE_URL}/api/v1`;
};

const Profile = () => {
  const { username } = useLocalSearchParams<{ username?: string }>();
  const displayName = Array.isArray(username) ? username[0] : username;
  const API_BASE = getApiBase();

  // User details from signup
  const [currentUsername, setCurrentUsername] = React.useState("");
  const [userEmail, setUserEmail] = React.useState("");
  const [userPhoneNumber, setUserPhoneNumber] = React.useState("");
  const [userBusinessName, setUserBusinessName] = React.useState("");
  const [userId, setUserId] = React.useState<number | null>(null);

  // Profile form state
  const [phoneNumber2, setPhoneNumber2] = React.useState("");
  const [businessAddress, setBusinessAddress] = React.useState("");
  const [pincode, setPincode] = React.useState("");
  const [businessDescription, setBusinessDescription] = React.useState("");
  const [gstin, setGstin] = React.useState("");
  const [state, setState] = React.useState("");
  const [businessType, setBusinessType] = React.useState("");
  const [businessCategory, setBusinessCategory] = React.useState("");
  const [signatureBase64, setSignatureBase64] = React.useState("");
  const [signatureUrl, setSignatureUrl] = React.useState("");
  const [logoUri, setLogoUri] = React.useState("");
  const [logoBase64, setLogoBase64] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("basic");
  const [dataLoaded, setDataLoaded] = React.useState(false);
  const { showAlert } = useAppAlert();

  // Get signature file URI - uses cached file instead of base64 to prevent memory crashes
  const getSignatureUri = React.useCallback(() => {
    // Prefer file URI (lightweight, memory-safe)
    if (signatureUrl && signatureUrl.trim() !== "" && !signatureUrl.startsWith("data:")) {
      return signatureUrl;
    }

    // Fallback to base64 only if file doesn't exist (for backward compatibility)
    if (signatureBase64 && signatureBase64.trim() !== "") {
      const trimmed = signatureBase64.trim();
      if (trimmed.startsWith("data:") || trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
        return trimmed;
      }
      return `data:image/png;base64,${trimmed}`;
    }

    return "";
  }, [signatureUrl, signatureBase64]);

  // Load user and profile data on component mount
  React.useEffect(() => {
    const initializeData = async () => {
      await loadUserDataFromStorage();
    };
    initializeData();
  }, []);

  // Set data as loaded when user data is available
  React.useEffect(() => {
    if (userId) {
      setDataLoaded(true);
    }
  }, [userId]);

  const loadUserDataFromStorage = async () => {
    try {
      const userData = await getUserData();

      if (userData) {
        let currentData = userData;

        // Sync with backend if username is available
        if (userData.username) {
          try {
            // Fetch from backend
            const response = await authenticatedFetch(`${API_BASE}/auth/user/${userData.username}`);
            if (response.ok) {
              const backendData = await response.json();

              currentData = {
                ...userData,
                ...backendData,
              };

              // Persist updated data
              await storeUserData(currentData);
              console.log("Synced user data from backend");
            }
          } catch (fetchErr) {
            console.error("Failed to sync with backend, using local data:", fetchErr);
          }
        }

        // Use the freshest data
        const finalData = currentData;

        // Set user data in state (default to empty string if undefined)
        setCurrentUsername(finalData.username || "");
        setUserEmail(finalData.email || "");
        setUserPhoneNumber(finalData.phoneNumber || "");
        setUserBusinessName(finalData.businessName || "");
        setUserId(finalData.id);

        // Also load merchant profile data from user data
        if (true) {
          setPhoneNumber2(finalData.phoneNumber2 || "");
          setBusinessAddress(finalData.businessAddress || "");
          setPincode(finalData.pincode || "");
          setBusinessDescription(finalData.businessDescription || "");
          setGstin(finalData.gstin || "");
          setState(finalData.state || "");
          setBusinessType(finalData.businessType || "");
          setBusinessCategory(finalData.businessCategory || "");

          // Store base64 for backend sync (but don't use for rendering)
          setSignatureBase64(finalData.signatureBase64 || "");

          // If we have base64, ensure we have a valid file
          let validSignatureUri = finalData.signatureUrl;

          if (validSignatureUri && validSignatureUri.trim() !== "") {
            try {
              const fileInfo = await FileSystem.getInfoAsync(validSignatureUri);
              if (!fileInfo.exists) {
                validSignatureUri = "";
              }
            } catch (e) {
              validSignatureUri = "";
            }
          }

          if ((!validSignatureUri || validSignatureUri === "") && finalData.signatureBase64 && finalData.signatureBase64.trim() !== "") {
            try {
              const cacheDir = (FileSystem as any).cacheDirectory || (FileSystem as any).documentDirectory || '/tmp/';
              const localUri = `${cacheDir}signature_${finalData.id || 'user'}_${Date.now()}.jpg`;
              const base64Data = finalData.signatureBase64.includes(',')
                ? finalData.signatureBase64.split(',')[1]
                : finalData.signatureBase64;

              await FileSystem.writeAsStringAsync(localUri, base64Data, {
                encoding: 'base64' as any,
              });

              validSignatureUri = localUri;
            } catch (fileError) {
              console.error("Error creating signature file:", fileError);
              validSignatureUri = "";
            }
          }

          setSignatureUrl(validSignatureUri || "");

          // Handle Logo hydration
          setLogoBase64(finalData.logoBase64 || "");

          let validLogoUri = finalData.logoUrl;

          // Check if file exists if we have a URI
          if (validLogoUri && validLogoUri.trim() !== "") {
            try {
              const fileInfo = await FileSystem.getInfoAsync(validLogoUri);
              if (!fileInfo.exists) {
                console.log("Logo file missing at", validLogoUri, "will recreate from base64");
                validLogoUri = ""; // Invalid, need to recreate
              }
            } catch (e) {
              console.error("Error checking logo file:", e);
              validLogoUri = "";
            }
          }

          if ((!validLogoUri || validLogoUri === "") && finalData.logoBase64 && finalData.logoBase64.trim() !== "") {
            try {
              const cacheDir = (FileSystem as any).cacheDirectory || (FileSystem as any).documentDirectory || '/tmp/';
              // Use a unique name timestamp to avoid caching issues if needed, or stick to consistent ID
              // Using ID is better for consistency, but we overwrite.
              const localUri = `${cacheDir}logo_${finalData.id || 'user'}_${Date.now()}.jpg`;

              const base64Data = finalData.logoBase64.includes(',')
                ? finalData.logoBase64.split(',')[1]
                : finalData.logoBase64;

              await FileSystem.writeAsStringAsync(localUri, base64Data, {
                encoding: 'base64' as any,
              });

              validLogoUri = localUri;
              console.log("Recreated logo file at", localUri);
            } catch (fileError) {
              console.error("Error creating logo file:", fileError);
              validLogoUri = "";
            }
          }

          setLogoUri(validLogoUri || "");
        }
      }
    } catch (error) {
      console.error("Error loading user data from storage:", error);
    }
  };





  const handleSubmit = async () => {
    // Validate required fields
    if (!userBusinessName.trim()) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Business name is required',
      });
      return;
    }

    if (!userEmail.trim()) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Email is required',
      });
      return;
    }

    if (!userPhoneNumber.trim()) {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Phone number is required',
      });
      return;
    }

    setLoading(true);
    try {
      console.log("Submit Debug - Logo URI:", logoUri);
      console.log("Submit Debug - Logo Base64 Length:", logoBase64 ? logoBase64.length : 0);

      // Update all user data including merchant profile fields in one API call
      const completeUserData = {
        email: userEmail.trim(),
        phoneNumber: userPhoneNumber.trim(),
        businessName: userBusinessName.trim(),
        // Merchant profile fields
        gstin: gstin.trim(),
        phoneNumber2: phoneNumber2.trim(),
        pincode: pincode.trim(),
        businessDescription: businessDescription.trim(),
        businessAddress: businessAddress.trim(),
        state: state.trim(),
        businessType: businessType.trim(),
        businessCategory: businessCategory.trim(),
        signatureBase64: signatureBase64.trim(),
        signatureUrl: signatureUrl.trim(),
        logoBase64: logoBase64.trim(),
        logoUrl: logoUri.trim()
      };

      const userResponse = await authenticatedFetch(`${API_BASE}/auth/user/${currentUsername}`, {
        method: "PUT",
        body: JSON.stringify(completeUserData)
      });

      if (userResponse.ok) {
        // Update user data in storage with all the new information
        const updatedUserData: UserData = {
          id: userId!,
          username: currentUsername,
          email: userEmail.trim(),
          phoneNumber: userPhoneNumber.trim(),
          businessName: userBusinessName.trim(),
          role: 'MERCHANT',
          // Merchant profile fields
          gstin: gstin.trim(),
          phoneNumber2: phoneNumber2.trim(),
          pincode: pincode.trim(),
          businessDescription: businessDescription.trim(),
          businessAddress: businessAddress.trim(),
          state: state.trim(),
          businessType: businessType.trim(),
          businessCategory: businessCategory.trim(),
          signatureBase64: signatureBase64.trim(),
          signatureUrl: signatureUrl.trim(),
          logoBase64: logoBase64.trim(),
          logoUrl: logoUri.trim()
        };

        await storeUserData(updatedUserData);

        showAlert({
          type: 'success',
          title: 'Success',
          message: 'Profile saved successfully! Your data has been stored in the database.',
        });
      } else {
        const errorText = await userResponse.text();
        console.error("Profile save error:", errorText);
        showAlert({
          type: 'error',
          title: 'Error',
          message: `Failed to save profile: ${errorText}`,
        });
      }
    } catch (error) {
      console.error("Submit error:", error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Could not connect to server. Please check your internet connection and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    loadUserDataFromStorage(); // Reset form to original values
  };

  const handleImageUpload = async () => {
    try {
      // Request permission to access media library
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showAlert({
          type: 'info',
          title: 'Permission Required',
          message: 'Sorry, we need camera roll permissions to upload images.',
        });
        return;
      }

      // Launch image picker with compression for signatures
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], // Use array format instead of deprecated MediaTypeOptions
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.5, // Reduce quality to compress image size (signatures don't need high quality)
        base64: true, // Get base64 data
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        setLoading(true);

        try {
          // Send base64 data as JSON instead of FormData (which has issues in React Native)
          const base64Data = asset.base64;

          // Determine MIME type more reliably
          let contentType: string;
          const uri = asset.uri.toLowerCase();
          if (uri.includes('.png')) {
            contentType = 'image/png';
          } else if (uri.includes('.gif')) {
            contentType = 'image/gif';
          } else if (uri.includes('.webp')) {
            contentType = 'image/webp';
          } else {
            contentType = 'image/jpeg'; // Default fallback
          }

          if (!base64Data) {
            showAlert({
              type: 'error',
              title: 'Error',
              message: 'Failed to process image data',
            });
            return;
          }


          // Check image size (base64 is ~33% larger than actual)
          const actualSizeMB = (base64Data.length * 3) / 4 / 1024 / 1024;
          const base64SizeMB = base64Data.length / 1024 / 1024;

          // Hard safety limit: reject very large images that can crash the app
          // Signatures should be small (typically < 0.5MB)
          const MAX_MB = 1.5;
          if (actualSizeMB > MAX_MB) {
            setLoading(false);
            showAlert({
              type: 'error',
              title: 'Image Too Large',
              message: `Selected image is ${actualSizeMB.toFixed(2)}MB. Please select a smaller, cropped image under ${MAX_MB}MB for your signature.`,
            });
            return;
          }

          // Function to perform the actual upload
          const performUpload = async () => {
            try {
              // Check if username is available
              if (!currentUsername || currentUsername.trim() === '') {
                setLoading(false);
                showAlert({
                  type: 'error',
                  title: 'Error',
                  message: 'User information not loaded. Please try again.',
                });
                return;
              }

              // Create data URL for backend (full base64 with prefix)
              const dataUrl = `data:${contentType};base64,${base64Data}`;

              // Upload to backend using the existing PUT endpoint
              const response = await authenticatedFetch(`${API_BASE}/auth/user/${currentUsername}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  signatureBase64: dataUrl,
                  signatureUrl: ''
                }),
              });

              if (response.ok) {
                const data = await response.json();

                const finalSignatureBase64 = data.signatureBase64 || dataUrl;

                // ✅ CRITICAL: Write to file system instead of storing in React state
                // This prevents memory crashes from large base64 strings
                try {
                  const cacheDir = (FileSystem as any).cacheDirectory || (FileSystem as any).documentDirectory || '/tmp/';
                  const localUri = `${cacheDir}signature_${userId || currentUsername}.jpg`;

                  // Extract base64 data (remove data:image/...;base64, prefix if present)
                  const base64Only = finalSignatureBase64.includes(',')
                    ? finalSignatureBase64.split(',')[1]
                    : finalSignatureBase64.replace(/^data:image\/[a-z]+;base64,/, '');

                  // Write to file system (memory-safe)
                  await FileSystem.writeAsStringAsync(localUri, base64Only, {
                    encoding: 'base64' as any,
                  });

                  // ✅ Store only lightweight file URI in state (not base64)
                  setSignatureUrl(localUri);

                  // Store base64 only for backend sync (minimal, not used for rendering)
                  setSignatureBase64(finalSignatureBase64);

                  // Update user data in storage
                  const userData = await getUserData();
                  if (userData) {
                    const updatedUserData: UserData = {
                      ...userData,
                      signatureBase64: finalSignatureBase64, // Keep for backend sync
                      signatureUrl: localUri // File URI for rendering
                    };
                    await storeUserData(updatedUserData);
                  }

                  showAlert({
                    type: 'success',
                    title: 'Success',
                    message: 'Signature image uploaded successfully!',
                  });
                } catch (fileError) {
                  console.error('Error writing signature to file system:', fileError);
                  // Fallback: still update state but warn user
                  setSignatureBase64(finalSignatureBase64);
                  showAlert({
                    type: 'info',
                    title: 'Warning',
                    message: 'Signature uploaded but file caching failed. App may be unstable with large images.',
                  });
                }
              } else {
                const errorText = await response.text();
                console.error('Upload error response:', errorText);
                showAlert({
                  type: 'error',
                  title: 'Error',
                  message: `Failed to upload signature: ${errorText || 'Unknown error'}`,
                });
              }
            } catch (error) {
              console.error('Upload error:', error);
              showAlert({
                type: 'error',
                title: 'Error',
                message: 'Failed to upload signature to server. Please try again.',
              });
            } finally {
              setLoading(false);
            }
          };

          // If image is within allowed size, proceed with upload
          performUpload();
        } catch (uploadError) {
          console.error('Upload error:', uploadError);
          showAlert({
            type: 'error',
            title: 'Error',
            message: 'Failed to upload signature to server. Please try again.',
          });
        } finally {
          setLoading(false);
        }
      }
    } catch (error) {
      console.error('Error selecting image:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to select image. Please try again.',
      });
    }
  };

  const handleRefresh = async () => {
    setDataLoaded(false);
    setLoading(true);

    try {
      // Load user data from storage (includes merchant profile data now)
      await loadUserDataFromStorage();
      setDataLoaded(true);
    } catch (error) {
      console.error("❌ Error during refresh:", error);
      setDataLoaded(true);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSignature = async () => {
    // Check if username is available
    if (!currentUsername || currentUsername.trim() === '') {
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'User information not loaded. Please try again.',
      });
      return;
    }

    showAlert({
      type: 'info',
      title: 'Confirm Delete',
      message: 'Are you sure you want to delete your signature? This action cannot be undone.',
      primaryLabel: 'Delete',
      onPrimaryPress: async () => {
            setLoading(true);
            try {
              // Use PUT endpoint to clear signature fields (same as upload)
              const response = await authenticatedFetch(`${API_BASE}/auth/user/${currentUsername}`, {
                method: 'PUT',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  signatureBase64: '',
                  signatureUrl: ''
                })
              });

              if (response.ok) {
                const data = await response.json();

                // Delete file from file system if it exists
                try {
                  if (signatureUrl && !signatureUrl.startsWith('data:') && !signatureUrl.startsWith('http')) {
                    const fileInfo = await FileSystem.getInfoAsync(signatureUrl);
                    if (fileInfo.exists) {
                      await FileSystem.deleteAsync(signatureUrl, { idempotent: true });
                    }
                  }
                } catch (fileError) {
                  console.error('Error deleting signature file:', fileError);
                  // Continue even if file deletion fails
                }

                // Clear local state
                setSignatureBase64('');
                setSignatureUrl('');

                // Update user data in storage
                try {
                  const userData = await getUserData();
                  if (userData) {
                    const updatedUserData: UserData = {
                      ...userData,
                      signatureBase64: '',
                      signatureUrl: ''
                    };
                    await storeUserData(updatedUserData);
                  }
                } catch (storageError) {
                  console.error('Error updating storage:', storageError);
                }

                showAlert({
                  type: 'success',
                  title: 'Success',
                  message: 'Signature deleted successfully!',
                });
              } else {
                const errorText = await response.text();
                console.error('Delete error response:', errorText);
                showAlert({
                  type: 'error',
                  title: 'Error',
                  message: `Failed to delete signature: ${errorText || 'Unknown error'}`,
                });
              }
            } catch (error) {
              console.error('Delete signature error:', error);
              showAlert({
                type: 'error',
                title: 'Error',
                message: 'Failed to delete signature. Please try again.',
              });
            } finally {
              setLoading(false);
            }
          },
      secondaryLabel: 'Cancel',
    });
  };

  const handleLogoSelect = async () => {
    try {
      // Request permission to access media library
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        showAlert({
          type: 'info',
          title: 'Permission Required',
          message: 'Sorry, we need camera roll permissions to upload logo.',
        });
        return;
      }

      // Launch image picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], // Use array format instead of deprecated MediaTypeOptions
        allowsEditing: true,
        aspect: [1, 1], // Square aspect ratio for logo
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setLogoUri(asset.uri);

        if (asset.base64) {
          let contentType: string;
          const uri = asset.uri.toLowerCase();
          if (uri.includes('.png')) {
            contentType = 'image/png';
          } else if (uri.includes('.webp')) {
            contentType = 'image/webp';
          } else {
            contentType = 'image/jpeg';
          }
          const dataUrl = `data:${contentType};base64,${asset.base64}`;
          setLogoBase64(dataUrl);
        }
        showAlert({
          type: 'success',
          title: 'Success',
          message: 'Logo selected successfully!',
        });
      }
    } catch (error) {
      console.error('Error selecting logo:', error);
      showAlert({
        type: 'error',
        title: 'Error',
        message: 'Failed to select logo. Please try again.',
      });
    }
  };

  // Calculate profile completion percentage
  const calculateCompletion = () => {
    const fields = [
      userBusinessName,
      userPhoneNumber,
      userEmail,
      businessAddress,
      pincode,
      businessDescription,
      gstin,
      state,
      businessType,
      businessCategory,
      signatureUrl,
      logoUri
    ];

    const filledFields = fields.filter(field => field && field.trim() !== "").length;
    const totalFields = fields.length;

    return totalFields > 0 ? (filledFields / totalFields) * 100 : 0;
  };

  const completionPercentage = calculateCompletion();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header - Outside ScrollView for proper alignment */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={22} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.businessProfile}>Business Profile</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>



        {/* Loading Status */}
        {loading && (
          <View style={styles.loadingIndicator}>
            <LoadingSpinner size={60} />
            <Text style={styles.loadingText}>Loading profile data...</Text>
          </View>
        )}

        {/* Business Card Slider */}
        <ProfileCardSlider
          userData={{
            businessName: userBusinessName,
            serviceDescription: businessDescription,
            phoneNumber: userPhoneNumber,
            email: userEmail,
            businessAddress: businessAddress
          }}
          logoUri={logoUri}
          onLogoSelect={handleLogoSelect}
          completionPercentage={completionPercentage}
        />

        {/* Business Growth Message */}
        <Text style={styles.businessGrowthText}>
          67% businessmen saw their business increase after sharing their visiting card
        </Text>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "basic" && styles.activeTab]}
            onPress={() => setActiveTab("basic")}
          >
            <Text style={[styles.tabText, activeTab === "basic" && styles.activeTabText]}>Basic Details</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === "business" && styles.activeTab]}
            onPress={() => setActiveTab("business")}
          >
            <Text style={[styles.tabText, activeTab === "business" && styles.activeTabText]}>Business Details</Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === "basic" && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Basic details</Text>
            <Text style={styles.sectionSubtitle}>Keep your key business information up to date.</Text>
            <View style={styles.sectionDivider} />
            {/* Basic Details Form */}
            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Business Name</Text>
              <TextInput
                style={styles.fieldInput}
                value={userBusinessName}
                onChangeText={setUserBusinessName}
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>GSTIN</Text>
              <View style={styles.gstinContainer}>
                <TextInput
                  style={styles.fieldInput}
                  value={gstin}
                  onChangeText={setGstin}
                  autoCapitalize="characters"
                  maxLength={15}
                  editable={!loading}
                />
                <Text style={styles.showOnCard}>Show on Card</Text>
              </View>
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Phone Number 1</Text>
              <TextInput
                style={styles.fieldInput}
                value={userPhoneNumber}
                onChangeText={setUserPhoneNumber}
                keyboardType="phone-pad"
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Phone Number 2</Text>
              <TextInput
                style={styles.fieldInput}
                value={phoneNumber2}
                onChangeText={setPhoneNumber2}
                keyboardType="phone-pad"
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Email ID</Text>
              <TextInput
                style={styles.fieldInput}
                value={userEmail}
                onChangeText={setUserEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Business Address</Text>
              <TextInput
                style={[styles.fieldInput, styles.multilineInput]}
                value={businessAddress}
                onChangeText={setBusinessAddress}
                multiline
                numberOfLines={2}
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>PIN Code</Text>
              <TextInput
                style={styles.fieldInput}
                value={pincode}
                onChangeText={setPincode}
                keyboardType="numeric"
                maxLength={6}
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Business Description</Text>
              <TextInput
                style={[styles.fieldInput, styles.multilineInput]}
                value={businessDescription}
                onChangeText={setBusinessDescription}
                multiline
                numberOfLines={3}
                editable={!loading}
              />
            </View>
          </View>
        )}

        {activeTab === "business" && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Business details</Text>
            <Text style={styles.sectionSubtitle}>These details appear on invoices and business cards.</Text>
            <View style={styles.sectionDivider} />
            {/* Business Details Form */}
            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>State</Text>
              <TextInput
                style={styles.fieldInput}
                value={state}
                onChangeText={setState}
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Business Type</Text>
              <TextInput
                style={styles.fieldInput}
                value={businessType}
                onChangeText={setBusinessType}
                editable={!loading}
              />
            </View>

            <View style={styles.formField}>
              <Text style={styles.fieldLabel}>Business Category</Text>
              <TextInput
                style={styles.fieldInput}
                value={businessCategory}
                onChangeText={setBusinessCategory}
                editable={!loading}
              />
            </View>
          </View>
        )}

        {/* Signature Section */}
        {/* <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Invoice signature</Text>
          <Text style={styles.sectionSubtitle}>This signature will be used on your bills and receipts.</Text>
          <View style={styles.sectionDivider} />

          <View style={styles.signatureContainer}>
            <View style={styles.signatureBox}>
            {getSignatureUri() ? (
              <Image
                key={getSignatureUri().substring(0, 50)} // Force re-render when signature changes
                source={{ uri: getSignatureUri() }}
                style={styles.signatureImage}
                resizeMode="contain"
                onError={(error) => {
                  // Signature image failed to load
                }}
                onLoad={() => {
                  // Signature image loaded successfully
                }}
              />
            ) : (
              <Text style={styles.createSignatureText}>No signature uploaded</Text>
            )}
            </View>

            <View style={styles.signatureOptions}>
              <TouchableOpacity
                style={[styles.signatureButton, styles.signatureButtonSecondary, (!signatureBase64 || loading) && styles.signatureButtonDisabled]}
                onPress={handleDeleteSignature}
                disabled={!signatureBase64 || loading}
              >
                <Text style={[styles.signatureButtonText, styles.signatureButtonSecondaryText]}>Delete</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.signatureButton, styles.signatureButtonPrimary, loading && styles.signatureButtonDisabled]}
                onPress={handleImageUpload}
                disabled={loading}
              >
                <Text style={[styles.signatureButtonText, styles.signatureButtonPrimaryText]}>Upload</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View> */}

        {/* Hidden inputs for signature data */}
        {/* <TextInput
          style={styles.hiddenInput}
          value={signatureUrl}
          onChangeText={setSignatureUrl}
          editable={!loading}
        />

        <TextInput
          style={styles.hiddenInput}
          value={signatureBase64}
          onChangeText={setSignatureBase64}
          multiline
          editable={!loading}
        /> */}



        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.cancelButton, loading && styles.disabledBtn]}
            onPress={handleCancel}
            disabled={loading}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.submitButton, loading && styles.disabledBtn]}
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text style={styles.submitButtonText}>
              {loading ? "Saving to Database..." : "Save Profile"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: "#d3e4f4"
//   },
//   scrollContent: {
//     paddingBottom: 20
//   },

//   // Header
//   header: {
//     height: 73,
//     backgroundColor: "#fff",
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     paddingHorizontal: 16,
//     marginBottom: 20
//   },
//   backButton: {
//     width: 40,
//     height: 40,
//     justifyContent: "center",
//     alignItems: "center"
//   },
//   backArrow: {
//     fontSize: 24,
//     color: "#000"
//   },
//   businessProfile: {
//     fontSize: 22,
//     fontFamily: "Inter-Bold",
//     fontWeight: "700",
//     color: "#000"
//   },
//   headerRight: {
//     width: 40,
//     height: 40,
//     justifyContent: "center",
//     alignItems: "center"
//   },

//   // Business Card
//   businessCard: {
//     backgroundColor: "#fff",
//     borderRadius: 20,
//     marginHorizontal: 21,
//     marginBottom: 20,
//     height: 177,
//     position: "relative",
//     shadowColor: "#000",
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 4,
//   },
//   cardContent: {
//     padding: 16,
//     paddingLeft: 50
//   },
//   businessName: {
//     fontSize: 15,
//     fontFamily: "Poppins-Bold",
//     fontWeight: "700",
//     color: "#000",
//     marginBottom: 4
//   },
//   serviceDescription: {
//     fontSize: 10,
//     fontFamily: "Poppins-Regular",
//     color: "#000",
//     marginBottom: 8
//   },
//   phoneNumbers: {
//     fontSize: 10,
//     fontFamily: "Poppins-Regular",
//     color: "#000",
//     marginBottom: 4
//   },
//   address: {
//     fontSize: 10,
//     fontFamily: "Poppins-Regular",
//     color: "#000",
//     marginBottom: 4,
//     lineHeight: 12
//   },
//   email: {
//     fontSize: 10,
//     fontFamily: "Poppins-Regular",
//     color: "#000"
//   },
//   emailLink: {
//     textDecorationLine: "underline"
//   },
//   shareCardButton: {
//     position: "absolute",
//     bottom: 20,
//     alignSelf: "center",
//     backgroundColor: "#c92323",
//     borderRadius: 50,
//     paddingHorizontal: 20,
//     paddingVertical: 8,
//     left: 145,
//     width: 138,
//     height: 57,
//     justifyContent: "center",
//     alignItems: "center"
//   },
//   shareCardText: {
//     color: "#fff",
//     fontSize: 15,
//     fontFamily: "Poppins-Medium",
//     fontWeight: "500"
//   },
//   redStripe: {
//     position: "absolute",
//     left: 55,
//     top: 40,
//     width: 3,
//     height: 77,
//     backgroundColor: "#fb2a2a",
//     borderRadius: 5
//   },

//   // Business Growth Message
//   businessGrowthText: {
//     fontSize: 12,
//     fontFamily: "Poppins-Regular",
//     color: "#000",
//     opacity: 0.5,
//     textAlign: "center",
//     marginHorizontal: 36,
//     marginBottom: 20,
//     lineHeight: 15
//   },



//   // Tab Navigation
//   tabContainer: {
//     flexDirection: "row",
//     backgroundColor: "#fff",
//     marginHorizontal: 0,
//     marginBottom: 20
//   },
//   tab: {
//     flex: 1,
//     paddingVertical: 15,
//     alignItems: "center",
//     borderBottomWidth: 2,
//     borderBottomColor: "transparent"
//   },
//   activeTab: {
//     borderBottomColor: "#d93b3b"
//   },
//   tabText: {
//     fontSize: 16,
//     fontFamily: "Inter-Medium",
//     fontWeight: "500",
//     color: "#999"
//   },
//   activeTabText: {
//     color: "#d93b3b"
//   },

//   // Form Fields
//   formField: {
//     marginBottom: 20,
//     marginHorizontal: 23
//   },
//   fieldLabel: {
//     fontSize: 14,
//     fontFamily: "Poppins-Regular",
//     color: "#000",
//     opacity: 0.5,
//     marginBottom: 8,
//     marginLeft: 2
//   },
//   fieldInput: {
//     height: 66,
//     borderWidth: 1,
//     borderColor: "#000",
//     borderRadius: 15,
//     backgroundColor: "#fff",
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     fontSize: 16,
//     color: "#000",
//     opacity: 0.6
//   },
//   multilineInput: {
//     height: 100,
//     textAlignVertical: "top"
//   },
//   gstinContainer: {
//     position: "relative"
//   },
//   showOnCard: {
//     position: "absolute",
//     right: 16,
//     top: 22,
//     fontSize: 12,
//     color: "#666",
//     opacity: 0.7
//   },

//   // Signature Section
//   signatureTitle: {
//     fontSize: 14,
//     fontFamily: "Poppins-Regular",
//     color: "#000",
//     opacity: 0.8,
//     marginLeft: 23,
//     marginBottom: 10
//   },
//   signatureContainer: {
//     marginHorizontal: 23,
//     marginBottom: 20
//   },
//   signatureBox: {
//     height: 151,
//     backgroundColor: "#eeeded",
//     borderRadius: 15,
//     borderWidth: 1,
//     borderColor: "rgba(0, 0, 0, 0)",
//     opacity: 0.6,
//     justifyContent: "center",
//     alignItems: "center",
//     marginBottom: 15
//   },
//   createSignatureText: {
//     fontSize: 10,
//     fontFamily: "Poppins-Regular",
//     color: "#000"
//   },
//   signatureOptions: {
//     flexDirection: "row",
//     justifyContent: "space-around"
//   },
//   signatureButton: {
//     width: 115,
//     height: 25,
//     backgroundColor: "#d3e4f4",
//     borderRadius: 10,
//     justifyContent: "center",
//     alignItems: "center"
//   },
//   signatureButtonText: {
//     fontSize: 14,
//     fontFamily: "Poppins-Regular",
//     color: "#000",
//     opacity: 0.8
//   },

//   // Hidden inputs for signature data
//   hiddenInput: {
//     height: 0,
//     opacity: 0
//   },

//   // Action Buttons
//   actionButtons: {
//     flexDirection: "row",
//     marginHorizontal: 0,
//     marginTop: 20
//   },
//   cancelButton: {
//     flex: 1,
//     height: 57,
//     backgroundColor: "#fff",
//     justifyContent: "center",
//     alignItems: "center"
//   },
//   cancelButtonText: {
//     fontSize: 20,
//     fontFamily: "Poppins-Bold",
//     fontWeight: "700",
//     color: "#000"
//   },
//   submitButton: {
//     flex: 1,
//     height: 57,
//     backgroundColor: "#c92323",
//     justifyContent: "center",
//     alignItems: "center"
//   },
//   submitButtonText: {
//     fontSize: 20,
//     fontFamily: "Poppins-Bold",
//     fontWeight: "700",
//     color: "#fff"
//   },
//   disabledBtn: {
//     opacity: 0.6
//   },
//   loadingOverlay: {
//     position: "absolute",
//     top: 0,
//     left: 0,
//     right: 0,
//     bottom: 0,
//     backgroundColor: "rgba(255, 255, 255, 0.8)",
//     justifyContent: "center",
//     alignItems: "center",
//     zIndex: 1,
//     borderRadius: 20
//   },
//   loadingText: {
//     fontSize: 14,
//     fontFamily: "Poppins-Medium",
//     color: "#666"
//   },
//   loadingIndicator: {
//     backgroundColor: "#f0f8ff",
//     borderRadius: 8,
//     padding: 15,
//     marginHorizontal: 21,
//     marginBottom: 15,
//     borderWidth: 1,
//     borderColor: "#e3f2fd",
//     alignItems: "center"
//   },
// });
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5", // Match dashboard background
  },
  scrollContent: {
    paddingBottom: 24,
    paddingHorizontal: 16,
  },

  // Header
  header: {
    minHeight: 56,
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    width: '100%',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: -8,
  },
  businessProfile: {
    fontSize: 18,
    fontFamily: "Inter-Bold",
    fontWeight: "700",
    color: "#111827",
    flex: 1,
    textAlign: "center",
    marginHorizontal: 8,
  },
  headerRight: {
    width: 40,
    height: 40,
  },

  // Business Card
  businessCard: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    marginHorizontal: 21,
    marginBottom: 20,
    height: 177,
    position: "relative",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 4,
  },
  cardContent: {
    padding: 16,
    paddingLeft: 50,
  },
  businessName: {
    fontSize: 15,
    fontFamily: "Poppins-Bold",
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 10,
    fontFamily: "Poppins-Regular",
    color: "rgba(0,0,0,0.75)",
    marginBottom: 8,
  },
  phoneNumbers: {
    fontSize: 10,
    fontFamily: "Poppins-Regular",
    color: "rgba(0,0,0,0.75)",
    marginBottom: 4,
  },
  address: {
    fontSize: 10,
    fontFamily: "Poppins-Regular",
    color: "rgba(0,0,0,0.7)",
    marginBottom: 4,
    lineHeight: 12,
  },
  email: {
    fontSize: 10,
    fontFamily: "Poppins-Regular",
    color: "#1a1a1a",
  },
  emailLink: {
    textDecorationLine: "underline",
  },
  shareCardButton: {
    position: "absolute",
    bottom: 20,
    alignSelf: "center",
    backgroundColor: "#e63946",
    borderRadius: 50,
    paddingHorizontal: 20,
    paddingVertical: 8,
    left: 145,
    width: 138,
    height: 57,
    justifyContent: "center",
    alignItems: "center",
  },
  shareCardText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Poppins-Medium",
    fontWeight: "500",
  },
  redStripe: {
    position: "absolute",
    left: 55,
    top: 40,
    width: 3,
    height: 77,
    backgroundColor: "#e63946",
    borderRadius: 5,
  },

  // Business Growth Message
  businessGrowthText: {
    fontSize: 12,
    fontFamily: "Poppins-Regular",
    color: "#666",
    textAlign: "center",
    marginHorizontal: 36,
    marginBottom: 20,
    lineHeight: 15,
  },

  // Tabs
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    marginBottom: 20,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  activeTab: {
    borderBottomColor: "#c6040a",
  },
  tabText: {
    fontSize: 16,
    fontFamily: "Inter-Medium",
    color: "#999",
  },
  activeTabText: {
    color: "#c6040a",
    fontWeight: "600",
  },

  // Form Fields
  formField: {
    marginBottom: 20,
    marginHorizontal: 0,
  },
  fieldLabel: {
    fontSize: 14,
    fontFamily: "Poppins-Regular",
    color: "rgba(0,0,0,0.6)",
    marginBottom: 8,
    marginLeft: 2,
  },
  fieldInput: {
    height: 60,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 12,
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 16,
    color: "#1a1a1a",
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    height: 0,
    width: 0,
  },
  multilineInput: {
    height: 100,
    textAlignVertical: "top",
  },
  gstinContainer: {
    position: "relative",
  },
  showOnCard: {
    position: "absolute",
    right: 16,
    top: 22,
    fontSize: 12,
    color: "rgba(0,0,0,0.5)",
  },

  // Signature Section
  signatureTitle: {
    fontSize: 14,
    fontFamily: "Poppins-Regular",
    color: "#1a1a1a",
    opacity: 0.8,
    marginLeft: 23,
    marginBottom: 10,
  },
  signatureContainer: {
    marginHorizontal: 0,
    marginBottom: 8,
  },
  signatureBox: {
    height: 151,
    backgroundColor: "#f1f1f1",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#ccc",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  signatureImage: {
    width: "95%",
    height: "95%",
    borderRadius: 10,
  },
  createSignatureText: {
    fontSize: 12,
    fontFamily: "Poppins-Regular",
    color: "rgba(0,0,0,0.7)",
  },
  signatureOptions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    columnGap: 12,
  },
  signatureButton: {
    minWidth: 110,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },
  signatureButtonText: {
    fontSize: 14,
    color: "#1a1a1a",
  },
  signatureButtonPrimary: {
    backgroundColor: "#c6040a",
  },
  signatureButtonPrimaryText: {
    color: "#ffffff",
    fontWeight: "600",
  },
  signatureButtonSecondary: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  signatureButtonSecondaryText: {
    color: "#555",
  },
  signatureButtonDisabled: {
    opacity: 0.5,
  },

  // Buttons
  sectionCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  sectionSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: "#6B7280",
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "#E5E7EB",
    marginVertical: 12,
  },
  actionButtons: {
    flexDirection: "row",
    marginTop: 20,
    marginHorizontal: 0,
  },
  cancelButton: {
    flex: 1,
    height: 57,
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
    borderTopLeftRadius: 12,
    borderBottomLeftRadius: 12,
    borderWidth: 1,
    borderColor: "#ddd",
  },
  cancelButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  submitButton: {
    flex: 1,
    height: 57,
    backgroundColor: "#c6040a",
    justifyContent: "center",
    alignItems: "center",
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  disabledBtn: {
    opacity: 0.6,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1,
    borderRadius: 20,
  },
  loadingText: {
    fontSize: 14,
    fontFamily: "Poppins-Medium",
    color: "#666",
  },
  loadingIndicator: {
    backgroundColor: "#e9eff5",
    borderRadius: 8,
    padding: 15,
    marginHorizontal: 21,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#d6e0f0",
    alignItems: "center",
    justifyContent: "center",
  },
});

const ProtectedProfile = () => {
  return (
    <ProtectedRoute>
      <Profile />
    </ProtectedRoute>
  );
};

export default ProtectedProfile;