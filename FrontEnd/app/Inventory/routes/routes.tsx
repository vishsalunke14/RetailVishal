import * as React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StackScreenProps } from '@react-navigation/stack';
import AddItems from '../add_items';
import SelectUnit from '../layout/select-unit';
import StockSummary from '../stockSummary';
import ItemSettings from '../item-settings';
import ShowAll from '../show-all';
import ImportItem from '../show-all/import-items';
import ExportItem from '../show-all/export-items';
import ItemWiseProfitLoss from '../show-all/item-wise-pnl';
import AdditionalFields from '../show-all/additional-fields';
import ItemDetails from '../show-all/item-details';
import LowStockSummary from '../show-all/low-stock-summary';
import ItemDetailsItemPage from '../item-details/item-details-item-page';
import AdjustStock from '../item-details/adjust-stock';
import MoreOptionsModal from '../more-options/more-options-dropdown';
import ActiveItems from '../more-options/active-items';
import InactiveItems from '../more-options/inactive-items';
import AddCategory from '../Models/add-category';
import Units from '../more-options/units';
import UnitForm from '../more-options/unit-form';
import UnitsSetConversion from '../more-options/units-set-conversion';
import UnitsUnitToItems from '../more-options/units-unit-to-items';

// Define the Item type that will be passed to the item-details screen
interface Item {
  id: string;
  name: string;
  salePrice: number;
  purchasePrice: number;
  stock: number;
}

type StockTransaction = {
  id: string;
  type: string; // e.g., 'Opening stock'
  date: string; // e.g., '24/09/2025'
  quantity: number;
  totalAmount: number;
};

export type RootStackParamList = {
  "Inventory/items": undefined;
  "Inventory/add_items": undefined;
  "Inventory/stockSummary": undefined;
  "Inventory/layout/select-unit": { selectedItemIds?: string[] } | undefined;
  "Authentication/Login": undefined;
  "Authentication/RegistrationPage": undefined;
  "User_Dashboard/Transaction": undefined;
  "Inventory/item-settings": undefined;
  "Inventory/show-all": undefined;
  "Inventory/show-all/import-items": undefined;
  "Inventory/show-all/export-items": undefined;
  "Inventory/show-all/item-wise-pnl": undefined;
  "Inventory/show-all/additional-fields": undefined;
  "Inventory/show-all/item-details": undefined;
  "Inventory/item-details/item-details-item-page": { 
    id: string;
    item?: {
      name: string;
      salePrice: number;
      stock: number;
    };
  };
  "Inventory/show-all/low-stock-summary": undefined;
  "Inventory/item-details/adjust-stock": undefined;
  "Inventory/more-options/more-options-dropdown"?: {
    onMarkActivePress?: () => void;
    onMarkInactivePress?: () => void;
    onUnitsPress?: () => void;
  };
  "Inventory/more-options/active-items"?: {
    onMarkActivePress?: () => void;
    onMarkInactivePress?: () => void;
    onUnitsPress?: () => void;
  };
  "Inventory/more-options/inactive-items"?: {
    onMarkActivePress?: () => void;
    onMarkInactivePress?: () => void;
    onUnitsPress?: () => void;
  };
  "Inventory/more-options/units": undefined;
  "Inventory/more-options/unit-form"?: { mode: 'add' } | { mode: 'edit'; unit: any };
  "Inventory/more-options/units-set-conversion": undefined;
  "Inventory/more-options/units-unit-to-items": undefined;
  "Inventory/add-category": undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function inventoryRouting() {
  return (
    <Stack.Navigator 
      screenOptions={{
        headerShown: false
      }}
    >
      <Stack.Screen name="Inventory/show-all" component={ShowAll} />
      <Stack.Screen name="Inventory/item-settings" component={ItemSettings} />
      <Stack.Screen name="Inventory/layout/select-unit" component={SelectUnit} />
      <Stack.Screen name="Inventory/stockSummary" component={StockSummary} />
      <Stack.Screen name="Inventory/add_items" component={AddItems} />
      <Stack.Screen name="Inventory/show-all/import-items" component={ImportItem} />
      <Stack.Screen name="Inventory/show-all/export-items" component={ExportItem} />
      <Stack.Screen name="Inventory/show-all/item-wise-pnl" component={ItemWiseProfitLoss} />
      <Stack.Screen name="Inventory/show-all/additional-fields" component={AdditionalFields} />
      <Stack.Screen name="Inventory/show-all/item-details" component={ItemDetails} />
      <Stack.Screen name="Inventory/item-details/item-details-item-page" component={ItemDetailsItemPage} />
      <Stack.Screen name="Inventory/show-all/low-stock-summary" component={LowStockSummary} />
      <Stack.Screen name="Inventory/item-details/adjust-stock" component={AdjustStock} />
      <Stack.Screen name="Inventory/more-options/more-options-dropdown">
        {(props) => (
          <MoreOptionsModal
            isVisible={true}
            onClose={() => props.navigation.goBack()}
            onMarkActivePress={props.route.params?.onMarkActivePress || (() => {})}
            onMarkInactivePress={props.route.params?.onMarkInactivePress || (() => {})}
            onUnitsPress={props.route.params?.onUnitsPress || (() => {})}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Inventory/more-options/units" component={Units} />
      <Stack.Screen name="Inventory/more-options/unit-form" component={UnitForm} />
      <Stack.Screen name="Inventory/more-options/units-set-conversion" component={UnitsSetConversion} />
      <Stack.Screen name="Inventory/more-options/units-unit-to-items" component={UnitsUnitToItems} />
        <Stack.Screen name="Inventory/more-options/active-items">
        {(props) => (
          <ActiveItems
            isVisible={true}
            onClose={() => props.navigation.goBack()}
            onMarkActivePress={props.route.params?.onMarkActivePress || (() => {})}
            onMarkInactivePress={props.route.params?.onMarkInactivePress || (() => {})}
            onUnitsPress={props.route.params?.onUnitsPress || (() => {})}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Inventory/more-options/inactive-items">
        {(props) => (
          <InactiveItems
            isVisible={true}
            onClose={() => props.navigation.goBack()}
            onMarkActivePress={props.route.params?.onMarkActivePress || (() => {})}
            onMarkInactivePress={props.route.params?.onMarkInactivePress || (() => {})}
            onUnitsPress={props.route.params?.onUnitsPress || (() => {})}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Inventory/add-category" component={AddCategory} />
      </Stack.Navigator>
  );
}
