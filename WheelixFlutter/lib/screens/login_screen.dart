import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../services/supabase_config.dart';
import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';
import 'driver_shell.dart';
import 'forgot_password_screen.dart';
import 'onboarding_screen.dart';
import 'shop/shop_login_screen.dart';
import 'signup_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with SingleTickerProviderStateMixin {
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _showPassword = false;
  bool _submitting = false;
  String? _emailError;
  String? _passwordError;
  String? _generalError;

  late final AnimationController _heroAnim;

  @override
  void initState() {
    super.initState();
    _heroAnim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 560),
    )..forward();
  }

  @override
  void dispose() {
    _heroAnim.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _handleLogin(AppState state) async {
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;

    setState(() {
      _emailError = null;
      _passwordError = null;
      _generalError = null;
    });

    var valid = true;
    if (email.isEmpty) {
      _emailError = 'Email is required';
      valid = false;
    } else if (!RegExp(r'^\S+@\S+\.\S+$').hasMatch(email)) {
      _emailError = 'Enter a valid email address';
      valid = false;
    }
    if (password.isEmpty) {
      _passwordError = 'Password is required';
      valid = false;
    }
    if (!valid) {
      setState(() {});
      return;
    }

    setState(() => _submitting = true);
    try {
      if (isSupabaseConfigured) {
        final res = await Supabase.instance.client.auth.signInWithPassword(
          email: email,
          password: password,
        );
        if (res.user == null) {
          setState(() => _generalError = 'Incorrect email or password.');
          return;
        }
        await state.loadProfile();
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(
            builder: (_) => state.onboardingCompleted
                ? const DriverShell()
                : const OnboardingScreen(),
          ),
        );
      } else {
        // Preview mode when Supabase credentials are not passed via --dart-define
        state.displayEmail = email;
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const OnboardingScreen()),
        );
      }
    } on AuthException catch (e) {
      setState(() => _generalError = e.message);
    } catch (_) {
      setState(() => _generalError = 'Incorrect email or password.');
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [
              WheelixColors.darkBg1,
              WheelixColors.darkBg2,
              WheelixColors.lightBg3,
            ],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: Stack(
          children: [
            const WheelixGlowBlob(
              top: -120,
              right: -40,
              size: 260,
              color: Color(0x2EE23744),
            ),
            SafeArea(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      FadeTransition(
                        opacity: CurvedAnimation(
                          parent: _heroAnim,
                          curve: Curves.easeOutCubic,
                        ),
                        child: Column(
                          children: [
                            const Text(
                              'Welcome Back',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 32,
                                fontWeight: FontWeight.w800,
                                color: WheelixColors.darkText,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Sign in to continue with Wheelix',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                fontSize: 15,
                                color: WheelixColors.darkText.withValues(alpha: 0.75),
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 24),
                      Container(
                        padding: const EdgeInsets.all(18),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(24),
                          border: Border.all(color: WheelixColors.lightBorder),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFF512A21).withValues(alpha: 0.12),
                              blurRadius: 16,
                              offset: const Offset(0, 8),
                            ),
                          ],
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            _AuthInputField(
                              controller: _emailCtrl,
                              hint: 'Email',
                              icon: Icons.mail_outline_rounded,
                              keyboardType: TextInputType.emailAddress,
                              onChanged: (_) {
                                if (_emailError != null) {
                                  setState(() => _emailError = null);
                                }
                              },
                            ),
                            if (_emailError != null)
                              _ErrorLabel(text: _emailError!),
                            const SizedBox(height: 16),
                            _AuthInputField(
                              controller: _passwordCtrl,
                              hint: 'Password',
                              icon: Icons.lock_outline_rounded,
                              obscureText: !_showPassword,
                              suffix: IconButton(
                                onPressed: () => setState(
                                  () => _showPassword = !_showPassword,
                                ),
                                icon: Icon(
                                  _showPassword
                                      ? Icons.visibility_rounded
                                      : Icons.visibility_off_rounded,
                                  color: WheelixColors.accent,
                                  size: 22,
                                ),
                              ),
                              onChanged: (_) {
                                if (_passwordError != null) {
                                  setState(() => _passwordError = null);
                                }
                              },
                            ),
                            if (_passwordError != null)
                              _ErrorLabel(text: _passwordError!),
                            if (_generalError != null) ...[
                              const SizedBox(height: 6),
                              _ErrorLabel(text: _generalError!),
                            ],
                            Align(
                              alignment: Alignment.centerRight,
                              child: TextButton(
                                onPressed: _submitting
                                    ? null
                                    : () => Navigator.of(context).push(
                                          MaterialPageRoute(
                                            builder: (_) =>
                                                const ForgotPasswordScreen(),
                                          ),
                                        ),
                                child: const Text(
                                  'Forgot Password?',
                                  style: TextStyle(
                                    color: WheelixColors.accent,
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 6),
                            SizedBox(
                              height: 52,
                              child: ElevatedButton(
                                style: ElevatedButton.styleFrom(
                                  backgroundColor: WheelixColors.accent,
                                  foregroundColor: Colors.white,
                                  shape: RoundedRectangleBorder(
                                    borderRadius: BorderRadius.circular(14),
                                  ),
                                ),
                                onPressed: _submitting
                                    ? null
                                    : () => _handleLogin(state),
                                child: Text(
                                  _submitting ? 'Signing in...' : 'Login',
                                  style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ),
                            const SizedBox(height: 16),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Text(
                                  "Don't have an account?",
                                  style: TextStyle(
                                    color: WheelixColors.lightMuted,
                                    fontSize: 13,
                                  ),
                                ),
                                GestureDetector(
                                  onTap: _submitting
                                      ? null
                                      : () => Navigator.of(context).push(
                                            MaterialPageRoute(
                                              builder: (_) =>
                                                  const SignupScreen(),
                                            ),
                                          ),
                                  child: const Text(
                                    ' Sign Up',
                                    style: TextStyle(
                                      color: WheelixColors.accent,
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 10),
                            Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                const Text(
                                  'Switch account to shop?',
                                  style: TextStyle(
                                    color: WheelixColors.lightMuted,
                                    fontSize: 13,
                                  ),
                                ),
                                GestureDetector(
                                  onTap: _submitting
                                      ? null
                                      : () => Navigator.of(context).push(
                                            MaterialPageRoute(
                                              builder: (_) =>
                                                  const ShopLoginScreen(),
                                            ),
                                          ),
                                  child: const Text(
                                    ' Shop',
                                    style: TextStyle(
                                      color: WheelixColors.accent,
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            if (!isSupabaseConfigured) ...[
                              const SizedBox(height: 12),
                              Text(
                                'Preview mode: pass --dart-define-from-file=config/supabase.local.json for live auth.',
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  fontSize: 11,
                                  color: WheelixColors.lightMuted
                                      .withValues(alpha: 0.8),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AuthInputField extends StatelessWidget {
  const _AuthInputField({
    required this.controller,
    required this.hint,
    required this.icon,
    this.obscureText = false,
    this.keyboardType,
    this.suffix,
    this.onChanged,
  });

  final TextEditingController controller;
  final String hint;
  final IconData icon;
  final bool obscureText;
  final TextInputType? keyboardType;
  final Widget? suffix;
  final ValueChanged<String>? onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 52,
      decoration: BoxDecoration(
        color: WheelixColors.lightSurfaceAlt,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: WheelixColors.lightInputBorder),
      ),
      padding: const EdgeInsets.symmetric(horizontal: 12),
      child: Row(
        children: [
          Icon(icon, size: 20, color: WheelixColors.accent),
          const SizedBox(width: 8),
          Expanded(
            child: TextField(
              controller: controller,
              obscureText: obscureText,
              keyboardType: keyboardType,
              onChanged: onChanged,
              style: const TextStyle(fontSize: 15, color: Color(0xFF1E1A18)),
              decoration: InputDecoration(
                hintText: hint,
                hintStyle: const TextStyle(color: WheelixColors.lightPlaceholder),
                border: InputBorder.none,
                isDense: true,
              ),
            ),
          ),
          ?suffix,
        ],
      ),
    );
  }
}

class _ErrorLabel extends StatelessWidget {
  const _ErrorLabel({required this.text});
  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 6, left: 10),
      child: Text(
        text,
        style: const TextStyle(color: Color(0xFFC92626), fontSize: 12),
      ),
    );
  }
}
