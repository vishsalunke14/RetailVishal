import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';

const ChequeEmptyState: React.FC = () => {
  return (
    <View style={styles.content}>
      <View style={styles.iconContainer}>
        <Image
          source={require('../../../../assets/Menu/cheque-book.png')}
          style={styles.chequeImage}
          resizeMode="contain"
        />
      </View>

      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>Hey! You have not added any cheques yet. Any</Text>
        <Text style={styles.messageText}>payment involving cheque appears here</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  iconContainer: {
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chequeImage: {
    width: 200,
    height: 200,
  },
  messageContainer: {
    alignItems: 'center',
  },
  messageText: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default ChequeEmptyState;

