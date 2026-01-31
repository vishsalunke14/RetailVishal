import { Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

// Note: This utility function cannot use useAppAlert hook directly as it's not a React component
// We'll need to pass showAlert as a parameter or handle alerts differently
// For now, we'll keep Alert.alert here as it's a utility function used across the app
// Alternatively, we could refactor to accept an optional alert callback

export const sharePDF = async (fileUri: string, showAlert?: (options: any) => void) => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { Alert } = require('react-native');
  
  try {
    const fileInfo = await FileSystem.getInfoAsync(fileUri);
    if (!fileInfo.exists) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Error', message: 'PDF file not found.' });
      } else {
        Alert.alert("Error", "PDF file not found.");
      }
      return;
    }

    // Android needs accessible file path
    let shareUri = fileUri;

    if (Platform.OS === "android") {
      const fileName = fileUri.split("/").pop();
      const targetPath = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.copyAsync({ from: fileUri, to: targetPath });
      shareUri = targetPath;
    }

    if (!(await Sharing.isAvailableAsync())) {
      if (showAlert) {
        showAlert({ type: 'error', title: 'Error', message: 'Sharing is not available on this device.' });
      } else {
        Alert.alert("Error", "Sharing is not available on this device.");
      }
      return;
    }

    await Sharing.shareAsync(shareUri, {
      mimeType: "application/pdf",
      UTI: "com.adobe.pdf",
      dialogTitle: "Share Invoice PDF",
    });

  } catch (error) {
    console.error("❌ PDF Share Error:", error);
    if (showAlert) {
      showAlert({ type: 'error', title: 'Error', message: 'Unable to share PDF.' });
    } else {
      Alert.alert("Error", "Unable to share PDF.");
    }
  }
};
