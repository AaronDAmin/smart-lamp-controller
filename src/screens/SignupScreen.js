import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {useAuth} from '../context/AuthContext';
import {colors} from '../theme/colors';

const SignupScreen = ({navigation}) => {
  const {signUp} = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const onSignup = async () => {
    if (!email.trim() || !password.trim() || !confirmPassword.trim()) {
      setError('Tous les champs sont requis.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }
    try {
      setError('');
      await signUp({email: email.trim(), password});
    } catch (e) {
      if (String(e?.message || '').toLowerCase().includes('unique')) {
        setError('Cet email existe deja.');
      } else {
        setError('Inscription impossible.');
      }
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Creer un compte</Text>
      <View style={styles.card}>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor="#7A869C"
          style={styles.input}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Mot de passe"
          placeholderTextColor="#7A869C"
          style={styles.input}
          secureTextEntry
        />
        <TextInput
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Confirmer le mot de passe"
          placeholderTextColor="#7A869C"
          style={styles.input}
          secureTextEntry
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={onSignup}>
          <Text style={styles.buttonText}>S'inscrire</Text>
        </Pressable>
        <Pressable onPress={() => navigation.navigate('Login')}>
          <Text style={styles.link}>Deja un compte ? Connexion</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: 16,
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 14,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    backgroundColor: '#0C1526',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  error: {
    color: '#FF8F8F',
    fontSize: 12,
  },
  button: {
    backgroundColor: colors.primaryDark,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ECFFF2',
    fontWeight: '800',
  },
  link: {
    color: colors.primary,
    textAlign: 'center',
    fontWeight: '700',
    marginTop: 6,
  },
});

export default SignupScreen;
