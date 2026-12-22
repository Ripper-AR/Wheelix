import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../services/supabase_config.dart';
import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';
import 'login_screen.dart';
import 'onboarding_screen.dart';

class SignupScreen extends StatefulWidget {
  const SignupScreen({super.key});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  final _firstCtrl = TextEditingController();
  final _lastCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();

  bool _showPassword = false;
  bool _submitting = false;
  Uint8List? _avatarBytes;
  final Map<String, String> _errors = {};

  @override
  void dispose() {
    _firstCtrl.dispose();
    _lastCtrl.dispose();
    _emailCtrl.dispose();
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickAvatar() async {
    try {
      final picker = ImagePicker();
      final file = await picker.pickImage(
        source: ImageSource.gallery,
        maxWidth: 600,
        imageQuality: 70,
      );
      if (file == null) return;
      final bytes = await file.readAsBytes();
      if (mounted) setState(() => _avatarBytes = bytes);
    } catch (_) {}
  }

  Future<void> _submit(AppState state) async {
    final first = _firstCtrl.text.trim();
    final last = _lastCtrl.text.trim();
    final email = _emailCtrl.text.trim();
    final phone = _phoneCtrl.text.replaceAll(RegExp(r'[\s-]'), '');
    final password = _passwordCtrl.text;
    final confirm = _confirmCtrl.text;

    final nextErrors = <String, String>{};
    if (first.isEmpty) nextErrors['first'] = 'First name is required';
    if (last.isEmpty) nextErrors['last'] = 'Last name is required';
    if (email.isEmpty || !RegExp(r'^\S+@\S+\.\S+$').hasMatch(email)) {
      nextErrors['email'] = 'Enter a valid email address';
    }
    if (!RegExp(r'^\+?\d{8,15}$').hasMatch(phone)) {
      nextErrors['phone'] = 'Enter a valid phone number';
    }
    if (password.length < 8 ||
        !RegExp(r'[a-z]').hasMatch(password) ||
        !RegExp(r'[A-Z]').hasMatch(password) ||
        !RegExp(r'\d').hasMatch(password) ||
        !RegExp(r'[^A-Za-z0-9]').hasMatch(password)) {
      nextErrors['password'] =
          'Use 8+ chars with upper, lower, a number and a symbol';
    }
    if (confirm != password) nextErrors['confirm'] = 'Passwords do not match';

    setState(() {
      _errors
        ..clear()
        ..addAll(nextErrors);
    });
    if (nextErrors.isNotEmpty) return;

    setState(() => _submitting = true);
    try {
      if (isSupabaseConfigured) {
        final res = await Supabase.instance.client.auth.signUp(
          email: email,
          password: password,
          data: {
            'full_name': '$first $last',
            'display_name': '$first $last',
            'phone': phone,
          },
        );
        if (!mounted) return;
        if (res.session != null) {
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const OnboardingScreen()),
          );
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Account created! Check your email to confirm.'),
            ),
          );
          Navigator.of(context).pushReplacement(
            MaterialPageRoute(builder: (_) => const LoginScreen()),
          );
        }
      } else {
        state.displayName = '$first $last';
        state.displayEmail = email;
        state.displayPhone = phone;
        if (!mounted) return;
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const OnboardingScreen()),
        );
      }
    } on AuthException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(e.message)));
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
            colors: [WheelixColors.warmCream, Colors.white],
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
              color: Color(0x1EA33622),
            ),
            SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 20,
                ),
                child: Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(color: WheelixColors.lightBorder),
                    boxShadow: [
                      BoxShadow(
                        color: const Color(0xFF512A21).withValues(alpha: 0.1),
                        blurRadius: 16,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Text(
                            'Already have an account?',
                            style: TextStyle(
                              color: WheelixColors.lightMuted,
                              fontSize: 13,
                            ),
                          ),
                          GestureDetector(
                            onTap: () => Navigator.of(context).pop(),
                            child: const Text(
                              ' Login',
                              style: TextStyle(
                                color: WheelixColors.accent,
                                fontSize: 13,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'Create Account',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 28,
                          fontWeight: FontWeight.w800,
                          color: WheelixColors.warmDarkText,
                        ),
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Join Wheelix and start booking in seconds',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 14,
                          color: WheelixColors.lightMuted,
                        ),
                      ),
                      const SizedBox(height: 18),
                      Center(
                        child: GestureDetector(
                          onTap: _pickAvatar,
                          child: Container(
                            width: 96,
                            height: 96,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: WheelixColors.lightSurfaceAlt,
                              border: Border.all(
                                color: WheelixColors.lightInputBorder,
                                width: 2,
                              ),
                              image: _avatarBytes != null
                                  ? DecorationImage(
                                      image: MemoryImage(_avatarBytes!),
                                      fit: BoxFit.cover,
                                    )
                                  : null,
                            ),
                            child: _avatarBytes == null
                                ? const Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Icon(
                                        Icons.camera_alt_outlined,
                                        color: WheelixColors.accent,
                                        size: 28,
                                      ),
                                      SizedBox(height: 4),
                                      Text(
                                        'Upload photo',
                                        style: TextStyle(
                                          color: WheelixColors.accent,
                                          fontSize: 11,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  )
                                : null,
                          ),
                        ),
                      ),
                      const SizedBox(height: 18),
                      Row(
                        children: [
                          Expanded(
                            child: _boxInput(
                              _firstCtrl,
                              'First name',
                              error: _errors['first'],
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: _boxInput(
                              _lastCtrl,
                              'Last name',
                              error: _errors['last'],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      _boxInput(
                        _emailCtrl,
                        'Email address',
                        icon: Icons.mail_outline_rounded,
                        keyboardType: TextInputType.emailAddress,
                        error: _errors['email'],
                      ),
                      const SizedBox(height: 12),
                      _boxInput(
                        _phoneCtrl,
                        'Phone number',
                        icon: Icons.call_outlined,
                        keyboardType: TextInputType.phone,
                        error: _errors['phone'],
                      ),
                      const SizedBox(height: 12),
                      _boxInput(
                        _passwordCtrl,
                        'Password',
                        icon: Icons.lock_outline_rounded,
                        obscure: !_showPassword,
                        suffix: IconButton(
                          onPressed: () =>
                              setState(() => _showPassword = !_showPassword),
                          icon: Icon(
                            _showPassword
                                ? Icons.visibility_rounded
                                : Icons.visibility_off_rounded,
                            color: WheelixColors.accent,
                          ),
                        ),
                        error: _errors['password'],
                      ),
                      const SizedBox(height: 12),
                      _boxInput(
                        _confirmCtrl,
                        'Confirm password',
                        icon: Icons.lock_outline_rounded,
                        obscure: !_showPassword,
                        error: _errors['confirm'],
                      ),
                      const SizedBox(height: 20),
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
                          onPressed: _submitting ? null : () => _submit(state),
                          child: Text(
                            _submitting ? 'Creating account...' : 'Sign Up',
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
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

  Widget _boxInput(
    TextEditingController ctrl,
    String hint, {
    IconData? icon,
    bool obscure = false,
    TextInputType? keyboardType,
    Widget? suffix,
    String? error,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          height: 50,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: WheelixColors.lightSurfaceAlt,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: error != null
                  ? const Color(0xFFC92626)
                  : WheelixColors.lightInputBorder,
            ),
          ),
          child: Row(
            children: [
              if (icon != null) ...[
                Icon(icon, size: 19, color: WheelixColors.accent),
                const SizedBox(width: 8),
              ],
              Expanded(
                child: TextField(
                  controller: ctrl,
                  obscureText: obscure,
                  keyboardType: keyboardType,
                  style: const TextStyle(
                    fontSize: 14,
                    color: WheelixColors.warmDarkText,
                  ),
                  decoration: InputDecoration(
                    hintText: hint,
                    hintStyle: const TextStyle(
                      color: WheelixColors.lightPlaceholder,
                    ),
                    border: InputBorder.none,
                    isDense: true,
                  ),
                ),
              ),
              ?suffix,
            ],
          ),
        ),
        if (error != null)
          Padding(
            padding: const EdgeInsets.only(top: 4, left: 6),
            child: Text(
              error,
              style: const TextStyle(color: Color(0xFFC92626), fontSize: 11),
            ),
          ),
      ],
    );
  }
}
