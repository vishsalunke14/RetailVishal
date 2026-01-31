import React from "react";
import { MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import BottomSheetOptions from "../Components/BottomSheetOptions";

type PdfOptionsModalProps = {
  visible: boolean;
  onClose: () => void;
  onSelect?: (option: string) => void;
};

const PdfOptionsModal: React.FC<PdfOptionsModalProps> = ({ visible, onClose, onSelect }) => {
  const options = [
    { label: "Export PDF", icon: <Feather name="download" size={22} color="#374151" />, onPress: () => onSelect?.("Export PDF") },
    { label: "Share PDF", icon: <Feather name="share-2" size={22} color="#374151" />, onPress: () => onSelect?.("Share PDF") },
    { label: "Print PDF", icon: <MaterialCommunityIcons name="printer" size={22} color="#374151" />, onPress: () => onSelect?.("Print PDF") },
  ];

  return (
    <BottomSheetOptions
      title="PDF Options"
      visible={visible}
      onClose={onClose}
      options={options}
    />
  );
};

export default PdfOptionsModal;
