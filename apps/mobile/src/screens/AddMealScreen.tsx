import React from 'react';
import { View, Text, StyleSheet, Button, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { suggestFromPhoto } from '../lib/api';

export default function AddMealScreen({ navigation }: any) {
  const [image, setImage] = React.useState<any>(null);
  const [uploading, setUploading] = React.useState(false);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
    if (!res.canceled) {
      setImage(res.assets[0]);
    }
  };

  const takePhoto = async () => {
    const res = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!res.canceled) {
      setImage(res.assets[0]);
    }
  };

  const suggest = async () => {
    if (!image) return;
    try {
      setUploading(true);
      const file = { uri: image.uri, name: 'meal.jpg', type: 'image/jpeg' } as any;
      const out = await suggestFromPhoto(file);
      navigation.navigate('Confirm', { photoUrl: out.photoUrl, suggestion: out.suggestion });
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to analyze photo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add Meal</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button title="Pick from Library" onPress={pickImage} />
        <Button title="Take Photo" onPress={takePhoto} />
      </View>
      {image && (
        <View style={{ marginTop: 16 }}>
          <Image source={{ uri: image.uri }} style={{ width: '100%', height: 260, borderRadius: 8 }} />
          <View style={{ height: 12 }} />
          <Button title={uploading ? 'Analyzing…' : 'Analyze Photo'} onPress={suggest} disabled={uploading} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, flex: 1 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 }
});

