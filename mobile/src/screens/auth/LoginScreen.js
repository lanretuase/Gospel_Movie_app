/**
 * Login Screen - User authentication with biometric support
 * Features: Email/password login, biometric authentication, social login
 */

import React, {useState, useEffect, useContext} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import TouchID from 'react-native-touch-id';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Components
import CustomInput from '../../components/common/CustomInput';
import CustomButton from '../../components/common/CustomButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import SocialLoginButtons from '../../components/auth/SocialLoginButtons';

// Services
import {AuthService} from '../../services/AuthService';

// Context
import {AuthContext} from '../../context/AuthContext';

// Theme
import {Colors, Fonts, Spacing, BorderRadius} from '../../theme/Theme';

const {width: screenWidth, height: screenHeight} = Dimensions.get('window');

const LoginScreen = ({navigation}) => {
  const {login} = useContext(AuthContext);
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  useEffect(() => {
    checkBiometricAvailability();
    loadSavedCredentials();
  }, []);

  const checkBiometricAvailability = async () => {
    try {
      const biometryType = await TouchID.isSupported();
      setBiometricAvailable(!!biometryType);
    } catch (error) {
      setBiometricAvailable(false);
    }
  };

  const loadSavedCredentials = async () => {
    try {
      const savedEmail = await AuthService.getSavedEmail();
      if (savedEmail) {
        setFormData(prev => ({...prev, email: savedEmail}));
        setRememberMe(true);
      }
    } catch (error) {
      console.error('Error loading saved credentials:', error);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!AuthService.validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    setErrors({});

    try {
      const result = await login({
        email: formData.email.toLowerCase().trim(),
        password: formData.password,
        remember_me: rememberMe,
      });

      if (result.success) {
        // Save email if remember me is checked
        if (rememberMe) {
          await AuthService.saveEmail(formData.email);
        }

        // Enable biometric login if available and user wants it
        if (biometricAvailable) {
          Alert.alert(
            'Enable Biometric Login',
            'Would you like to enable biometric authentication for faster login?',
            [
              {text: 'Not Now', style: 'cancel'},
              {
                text: 'Enable',
                onPress: async () => {
                  await AuthService.enableBiometricAuth();
                },
              },
            ]
          );
        }
      } else {
        setErrors({general: result.error});
      }
    } catch (error) {
      setErrors({general: 'Login failed. Please try again.'});
    } finally {
      setIsLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      const biometricResult = await TouchID.authenticate('Login with biometrics', {
        title: 'Biometric Authentication',
        subtitle: 'Use your fingerprint or face to login',
        description: 'Place your finger on the sensor or look at the camera',
        fallbackLabel: 'Use Password',
        cancelLabel: 'Cancel',
      });

      if (biometricResult) {
        // Get saved credentials and login
        const savedCredentials = await AuthService.getSavedCredentials();
        if (savedCredentials) {
          const result = await login(savedCredentials);
          if (!result.success) {
            Alert.alert('Login Failed', 'Please login with your password.');
          }
        }
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
      if (error.name !== 'UserCancel') {
        Alert.alert('Authentication Failed', 'Please try again or use your password.');
      }
    }
  };

  const handleForgotPassword = () => {
    navigation.navigate('ForgotPassword');
  };

  const handleSocialLogin = async (provider) => {
    try {
      setIsLoading(true);
      // Implement social login logic here
      Alert.alert('Coming Soon', `${provider} login will be available soon!`);
    } catch (error) {
      Alert.alert('Login Failed', `Failed to login with ${provider}`);
    } finally {
      setIsLoading(false);
    }
  };

  const updateFormData = (field, value) => {
    setFormData(prev => ({...prev, [field]: value}));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({...prev, [field]: ''}));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <LinearGradient
        colors={Colors.gradientDark}
        style={styles.gradient}>
        
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Welcome Back</Text>
            <Text style={styles.subtitle}>Sign in to continue watching</Text>
          </View>

          {/* Logo */}
          <View style={styles.logoContainer}>
            <Icon name="movie" size={80} color={Colors.primary} />
            <Text style={styles.logoText}>Gospel Movies</Text>
          </View>

          {/* Login Form */}
          <View style={styles.formContainer}>
            
            {/* General Error */}
            {errors.general && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{errors.general}</Text>
              </View>
            )}

            {/* Email Input */}
            <CustomInput
              label="Email Address"
              value={formData.email}
              onChangeText={(value) => updateFormData('email', value)}
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
              leftIcon="email"
            />

            {/* Password Input */}
            <CustomInput
              label="Password"
              value={formData.password}
              onChangeText={(value) => updateFormData('password', value)}
              placeholder="Enter your password"
              secureTextEntry={!showPassword}
              error={errors.password}
              leftIcon="lock"
              rightIcon={showPassword ? 'visibility-off' : 'visibility'}
              onRightIconPress={() => setShowPassword(!showPassword)}
            />

            {/* Remember Me & Forgot Password */}
            <View style={styles.optionsRow}>
              <TouchableOpacity
                style={styles.rememberMeContainer}
                onPress={() => setRememberMe(!rememberMe)}>
                <Icon
                  name={rememberMe ? 'check-box' : 'check-box-outline-blank'}
                  size={24}
                  color={rememberMe ? Colors.primary : Colors.textSecondary}
                />
                <Text style={styles.rememberMeText}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleForgotPassword}>
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            {/* Login Button */}
            <CustomButton
              title="Sign In"
              onPress={handleLogin}
              loading={isLoading}
              style={styles.loginButton}
            />

            {/* Biometric Login */}
            {biometricAvailable && (
              <CustomButton
                title="Login with Biometrics"
                onPress={handleBiometricLogin}
                variant="secondary"
                leftIcon="fingerprint"
                style={styles.biometricButton}
              />
            )}

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Login */}
            <SocialLoginButtons onSocialLogin={handleSocialLogin} />

          </View>

          {/* Sign Up Link */}
          <View style={styles.signUpContainer}>
            <Text style={styles.signUpText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.signUpLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    fontSize: Fonts['3xl'],
    fontFamily: Fonts.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  subtitle: {
    fontSize: Fonts.base,
    fontFamily: Fonts.regular,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  logoText: {
    fontSize: Fonts.xl,
    fontFamily: Fonts.bold,
    color: Colors.primary,
    marginTop: Spacing.sm,
  },
  formContainer: {
    marginBottom: Spacing.xl,
  },
  errorContainer: {
    backgroundColor: Colors.error,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    color: Colors.white,
    fontSize: Fonts.sm,
    fontFamily: Fonts.medium,
    textAlign: 'center',
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rememberMeText: {
    color: Colors.textSecondary,
    fontSize: Fonts.sm,
    fontFamily: Fonts.regular,
    marginLeft: Spacing.sm,
  },
  forgotPasswordText: {
    color: Colors.primary,
    fontSize: Fonts.sm,
    fontFamily: Fonts.medium,
  },
  loginButton: {
    marginBottom: Spacing.md,
  },
  biometricButton: {
    marginBottom: Spacing.lg,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    color: Colors.textSecondary,
    fontSize: Fonts.sm,
    fontFamily: Fonts.medium,
    marginHorizontal: Spacing.md,
  },
  signUpContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto',
  },
  signUpText: {
    color: Colors.textSecondary,
    fontSize: Fonts.base,
    fontFamily: Fonts.regular,
  },
  signUpLink: {
    color: Colors.primary,
    fontSize: Fonts.base,
    fontFamily: Fonts.bold,
  },
});

export default LoginScreen;
