import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ShowAllItem } from "../Show_all-routes";

type Props = {
  options: ShowAllItem[];
};

const ShowAllGrid: React.FC<Props> = ({ options }) => {
  return (
    <View style={styles.optionsGrid}>
      {options.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[
            styles.optionItem,
            item.isComingSoon && styles.optionItemDisabled,
          ]}
          onPress={item.onPress}
          activeOpacity={0.7}
          disabled={item.isComingSoon}
        >
          <View
            style={[
              styles.iconContainer,
              item.isComingSoon && styles.iconContainerDisabled,
            ]}
          >
            <Ionicons
              name={item.icon}
              size={20}
              color={item.isComingSoon ? "#999" : "#333"}
            />
            {item.isPremium && (
              <View style={styles.premiumBadge}>
                <Ionicons name="diamond" size={10} color="#FFD700" />
              </View>
            )}
          </View>
          <Text
            style={[
              styles.itemTitle,
              item.isComingSoon && styles.itemTitleDisabled,
            ]}
          >
            {item.title}
          </Text>
          {item.isComingSoon && (
            <View style={styles.comingSoonBadge}>
              <Text style={styles.comingSoonBadgeText}>Coming Soon</Text>
            </View>
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  optionItem: {
    alignItems: "center",
    marginBottom: 25,
    paddingHorizontal: 5,
    width: "31%",
    position: "relative",
  },
  optionItemDisabled: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e0e0e0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    alignSelf: "center",
  },
  iconContainerDisabled: {
    backgroundColor: "#f5f5f5",
    borderColor: "#e0e0e0",
  },
  itemTitle: {
    fontSize: 12,
    color: "#333",
    textAlign: "center",
    fontWeight: "500",
    lineHeight: 16,
    width: "100%",
  },
  itemTitleDisabled: {
    color: "#999",
  },
  comingSoonBadge: {
    backgroundColor: "#E8E8E8",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  comingSoonBadgeText: {
    fontSize: 9,
    color: "#666",
    fontWeight: "600",
  },
  premiumBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#fff",
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFD700",
  },
});

export default ShowAllGrid;

