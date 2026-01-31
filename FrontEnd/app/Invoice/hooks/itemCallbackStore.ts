// Temporary storage for item callback
// This is a workaround since expo-router doesn't support function params
let itemSaveCallback: ((item: any) => void) | null = null;

export const setItemSaveCallback = (callback: (item: any) => void) => {
  itemSaveCallback = callback;
};

export const getItemSaveCallback = () => {
  return itemSaveCallback;
};

export const clearItemSaveCallback = () => {
  itemSaveCallback = null;
};

