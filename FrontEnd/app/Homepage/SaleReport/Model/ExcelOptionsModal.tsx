import React from "react";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import BottomSheetOptions from "../Components/BottomSheetOptions";

type ExcelOptionsModalProps = {
  visible: boolean;
  onClose: () => void;
  onSelect?: (option: string) => void;
};

const ExcelOptionsModal: React.FC<ExcelOptionsModalProps> = ({ visible, onClose, onSelect }) => {
  const options = [
    { label: "Export to Excel", icon: <MaterialCommunityIcons name="file-excel" size={22} color="#374151" />, onPress: () => onSelect?.("Export to Excel") },
    { label: "Share Excel", icon: <Feather name="share-2" size={22} color="#374151" />, onPress: () => onSelect?.("Share Excel") },
  ];

  return (
    <BottomSheetOptions
      title="Excel Options"
      visible={visible}
      onClose={onClose}
      options={options}
    />
  );
};

export default ExcelOptionsModal;
