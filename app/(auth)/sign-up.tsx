import { useAuth, useSignUp } from '@clerk/expo';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SignUp() {
  const { signUp, fetchStatus, errors } = useSignUp();
  const { isSignedIn, signOut } = useAuth();
  const router = useRouter();

  // Form states
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');

  // Error states
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [generalError, setGeneralError] = useState('');

  // Verification states
  const [pendingVerification, setPendingVerification] =
    useState(false);

  const [verificationComplete, setVerificationComplete] =
    useState(false);

  const isLoading = fetchStatus === 'fetching';

  // Sign Up function
  const onSignUpPress = async () => {
    setEmailError('');
    setPasswordError('');
    setGeneralError('');

    if (isSignedIn) {
      router.replace('/(root)/(tabs)');
      return;
    }

    let isValid = true;

    // Email validation
    if (!emailAddress.trim()) {
      setEmailError('Email is required');
      isValid = false;
    }

    // Password validation
    if (!password) {
      setPasswordError('Password is required');
      isValid = false;
    }

    if (!isValid) return;

    try {
      const { error } = await signUp.password({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        emailAddress: emailAddress.trim(),
        password,
      });

      if (error) {
        console.log(
          'Sign-up error:',
          JSON.stringify(error, null, 2)
        );

        setGeneralError('Unable to create account.');
        return;
      }

      // Send email verification code
      const { error: verificationError } =
        await signUp.verifications.sendEmailCode();

      if (verificationError) {
        console.log(
          'Verification error:',
          verificationError
        );

        setGeneralError(
          'Unable to send verification code.'
        );

        return;
      }

      // Display verification screen
      setPendingVerification(true);

      console.log('Verification code sent successfully');

    } catch (error) {
      console.log('Sign-up failed:', error);

      setGeneralError(
        'Something went wrong. Please try again.'
      );
    }
  };

  // Finalize session and navigate to Home
  const finalizeRegistration = async () => {
    const { error: finalizeError } = await signUp.finalize({
      navigate: ({ session }) => {

        // Check additional Clerk requirements
        if (session?.currentTask) {
          console.log(
            'Pending task:',
            JSON.stringify(session.currentTask, null, 2)
          );

          setGeneralError(
            'Additional account setup is required.'
          );

          return;
        }

        // Navigate to Home screen
        console.log('Registration completed successfully');

        router.replace('/(root)/(tabs)');
      },
    });

    if (finalizeError) {
      console.log('Finalize error:', finalizeError);

      setGeneralError(
        'Unable to complete registration. Please try again.'
      );
    }
  };

  // Verify OTP function
  const onVerifyPress = async () => {
    setGeneralError('');

    try {
      // Retry finalization if email is already verified
      if (signUp.status === 'complete') {
        await finalizeRegistration();
        return;
      }

      if (code.trim().length !== 6) {
        setGeneralError(
          'Please enter the 6-digit verification code.'
        );
        return;
      }

      const { error } =
        await signUp.verifications.verifyEmailCode({
          code: code.trim(),
        });

      if (error) {
        console.log(
          'Verification error:',
          JSON.stringify(error, null, 2)
        );

        setGeneralError('Invalid verification code.');
        return;
      }

      console.log('Sign-up status:', signUp.status);

      if (String(signUp.status) === 'complete') {
        setVerificationComplete(true);

        // Activate session and navigate to Home
        await finalizeRegistration();

      } else {
        console.log(
          'Missing fields:',
          signUp.missingFields
        );

        console.log(
          'Unverified fields:',
          signUp.unverifiedFields
        );

        setGeneralError(
          'Account setup is not complete.'
        );
      }

    } catch (error) {
      console.log('Verification failed:', error);

      setGeneralError(
        'Verification failed. Please try again.'
      );
    }
  };

  // Resend verification code
  const onResendCode = async () => {
    setGeneralError('');

    try {
      const { error } =
        await signUp.verifications.sendEmailCode();

      if (error) {
        console.log('Resend error:', error);

        setGeneralError(
          'Unable to resend verification code.'
        );

        return;
      }

      setCode('');

      console.log('New verification code sent');

    } catch (error) {
      console.log('Resend failed:', error);

      setGeneralError(
        'Unable to resend verification code.'
      );
    }
  };

  // Start over function
  const onStartOver = async () => {
    try {
      await signOut();
      await signUp.reset();

      setPendingVerification(false);
      setVerificationComplete(false);
      setCode('');
      setPassword('');
      setEmailError('');
      setPasswordError('');
      setGeneralError('');

    } catch (error) {
      console.log('Reset error:', error);

      setGeneralError(
        'Unable to reset registration.'
      );
    }
  };

  // ==========================================
  // OTP VERIFICATION SCREEN
  // ==========================================

  if (pendingVerification) {
    return (
      <SafeAreaView className="flex-1 bg-white">

        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >

          <View className="flex-1 items-start justify-center px-6 py-12">

            {/* Logo */}
            <Image
              source={require('../../assets/images/kribb.png')}
              className="w-32 h-16 mb-8"
              resizeMode="contain"
            />

            {/* Heading */}
            <Text className="text-3xl font-bold text-gray-700 mb-4">
              Verify Your Account
            </Text>

            <Text className="text-base text-gray-600 mb-4">
              We've sent a verification code to your {emailAddress}
            </Text>

            <View className="w-full">

              {/* Verification Code Input */}
              <TextInput
                className="w-full border border-gray-300 rounded-xl px-4 py-3 mb-4"
                placeholder="Enter verification code"
                placeholderTextColor="#9ca3af"
                value={code}
                onChangeText={(text) => {
                  setCode(text);
                  setGeneralError('');
                }}
                keyboardType="number-pad"
                maxLength={6}
                editable={!verificationComplete}
              />

              {/* Clerk Verification Error */}
              {errors?.fields?.code && (
                <Text className="text-red-500 text-sm mb-4">
                  {errors.fields.code.message}
                </Text>
              )}

              {/* General Error */}
              {generalError !== '' && (
                <Text className="text-red-500 text-sm mb-4">
                  {generalError}
                </Text>
              )}

              {/* Verify Button */}
              <TouchableOpacity
                onPress={onVerifyPress}
                disabled={isLoading}
                className="w-full bg-blue-500 rounded-xl px-4 py-3 mb-4"
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="text-white font-bold text-center">
                    {verificationComplete
                      ? 'Continue'
                      : 'Verify'}
                  </Text>
                )}
              </TouchableOpacity>

              {/* Resend Code */}
              {!verificationComplete && (
                <TouchableOpacity
                  onPress={onResendCode}
                  disabled={isLoading}
                  className="py-2"
                >
                  <Text className="text-blue-500 font-bold text-center">
                    Need a new code?
                  </Text>
                </TouchableOpacity>
              )}

              {/* Start Over */}
              <TouchableOpacity
                onPress={onStartOver}
                disabled={isLoading}
                className="py-2"
              >
                <Text className="text-blue-500 font-bold text-center">
                  Start over
                </Text>
              </TouchableOpacity>

              <View nativeID="clerk-captcha" />

            </View>

          </View>

        </ScrollView>

      </SafeAreaView>
    );
  }

  // ==========================================
  // CREATE ACCOUNT SCREEN
  // ==========================================

  return (
    <SafeAreaView className="flex-1 bg-white">

      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        className="bg-white"
        keyboardShouldPersistTaps="handled"
      >

        <View className="flex-1 items-start justify-center px-6 py-12">

          {/* Logo */}
          <Image
            source={require('../../assets/images/kribb.png')}
            className="w-32 h-16 mb-8"
            resizeMode="contain"
          />

          {/* Heading */}
          <Text className="text-3xl font-bold text-gray-700 mb-4">
            Create Account
          </Text>

          <Text className="text-base text-gray-600 mb-4">
            Find Your Perfect Home
          </Text>

          {/* First Name and Last Name */}
          <View className="flex-row w-full gap-3 mb-4">

            <TextInput
              className="flex-1 border border-gray-300 rounded-xl px-4 py-3"
              placeholder="First Name"
              placeholderTextColor="#9ca3af"
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
            />

            <TextInput
              className="flex-1 border border-gray-300 rounded-xl px-4 py-3"
              placeholder="Last Name"
              placeholderTextColor="#9ca3af"
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
            />

          </View>

          {/* Email Input */}
          <TextInput
            className="w-full border border-gray-300 rounded-xl px-4 py-3 mb-4"
            placeholder="Email"
            placeholderTextColor="#9ca3af"
            value={emailAddress}
            onChangeText={(text) => {
              setEmailAddress(text);
              setEmailError('');
              setGeneralError('');
            }}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {/* Email Error */}
          {!!(
            emailError ||
            errors?.fields?.emailAddress?.message
          ) && (
            <Text className="text-red-500 text-sm mb-2">
              {emailError ||
                errors?.fields?.emailAddress?.message}
            </Text>
          )}

          {/* Password Input */}
          <TextInput
            className="w-full border border-gray-300 rounded-xl px-4 py-3 mb-4"
            placeholder="Password"
            placeholderTextColor="#9ca3af"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              setPasswordError('');
              setGeneralError('');
            }}
            secureTextEntry
            autoCapitalize="none"
          />

          {/* Password Error */}
          {!!(
            passwordError ||
            errors?.fields?.password?.message
          ) && (
            <Text className="text-red-500 text-sm mb-2">
              {passwordError ||
                errors?.fields?.password?.message}
            </Text>
          )}

          {/* General Error */}
          {generalError !== '' && (
            <Text className="text-red-500 text-sm mb-4">
              {generalError}
            </Text>
          )}

          {/* Sign Up Button */}
          <TouchableOpacity
            onPress={onSignUpPress}
            disabled={isLoading}
            className="w-full bg-blue-500 rounded-xl px-4 py-3 mb-4"
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold text-center">
                Sign Up
              </Text>
            )}
          </TouchableOpacity>

          {/* Sign In Link */}
          <View className="flex-row justify-center">

            <Text className="text-gray-600">
              Already have an account?{' '}
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/sign-in')}
            >
              <Text className="text-blue-500 font-bold">
                Sign In
              </Text>
            </TouchableOpacity>

          </View>

          <View nativeID="clerk-captcha" />

        </View>

      </ScrollView>

    </SafeAreaView>
  );
}