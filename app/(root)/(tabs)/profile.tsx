import { useAuth } from "@clerk/expo";
import { useRouter } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";

export default function Profile() {
  const router = useRouter();
  const { signOut } = useAuth();
  const handleSignOut = async () => {
  try{
    await signOut();
    router.replace("/sign-in");
  } catch (error) {
    console.error("Error signing out:", error);
  }
};
  return (
    <View className="flex-1 items-center justify-center">
      <Text>Profile Screen</Text>

      <TouchableOpacity onPress={handleSignOut}>
        <Text>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}
