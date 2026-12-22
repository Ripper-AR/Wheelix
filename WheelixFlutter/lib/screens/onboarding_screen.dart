import 'package:flutter/material.dart';

import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';
import 'driver_shell.dart';

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key});

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  final _pageCtrl = PageController();
  int _index = 0;

  static const _slides = [
    (
      title: 'Verify your email',
      subtitle: 'Check your inbox mail',
      image: 'assets/onboarding/mail48.png',
      button: 'Next',
    ),
    (
      title: 'Find Nearby Services',
      subtitle: 'Locate the best car service stations around you',
      image: 'assets/onboarding/location-100.png',
      button: 'Next',
    ),
    (
      title: 'Easy Booking',
      subtitle: 'Schedule your car maintenance appointments',
      image: 'assets/onboarding/calendar-100.png',
      button: 'Next',
    ),
    (
      title: 'Expert Assistance',
      subtitle: 'Get instant help from our AI Mechanic',
      image: 'assets/onboarding/bot-100.png',
      button: 'Get Started',
    ),
  ];

  @override
  void dispose() {
    _pageCtrl.dispose();
    super.dispose();
  }

  Future<void> _next(AppState state) async {
    if (_index < _slides.length - 1) {
      await _pageCtrl.nextPage(
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOutCubic,
      );
    } else {
      await state.completeOnboarding();
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const DriverShell()),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    final palette = WheelixPalette.of(state.isDarkMode);

    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: palette.backgroundGradient,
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
              child: Column(
                children: [
                  Align(
                    alignment: Alignment.centerRight,
                    child: Padding(
                      padding: const EdgeInsets.only(top: 10, right: 20),
                      child: GestureDetector(
                        onTap: state.toggleDarkMode,
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 9,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: state.isDarkMode
                                  ? Colors.white.withValues(alpha: 0.35)
                                  : WheelixColors.accent.withValues(alpha: 0.3),
                            ),
                          ),
                          child: Text(
                            state.isDarkMode ? 'Light mode' : 'Dark mode',
                            style: TextStyle(
                              color: state.isDarkMode
                                  ? const Color(0xFFFFF8F2)
                                  : WheelixColors.accent,
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  Expanded(
                    child: PageView.builder(
                      controller: _pageCtrl,
                      itemCount: _slides.length,
                      onPageChanged: (i) => setState(() => _index = i),
                      itemBuilder: (context, i) {
                        final slide = _slides[i];
                        return Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 28),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Container(
                                width: 112,
                                height: 112,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: WheelixColors.lightSurfaceAlt,
                                  border: Border.all(
                                    color: WheelixColors.lightInputBorder,
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: const Color(0xFF512A21)
                                          .withValues(alpha: 0.12),
                                      blurRadius: 16,
                                      offset: const Offset(0, 8),
                                    ),
                                  ],
                                ),
                                child: Center(
                                  child: Image.asset(
                                    slide.image,
                                    width: 60,
                                    height: 60,
                                    fit: BoxFit.contain,
                                  ),
                                ),
                              ),
                              const SizedBox(height: 24),
                              Text(
                                slide.title,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  color: palette.text,
                                  fontSize: 26,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(height: 10),
                              Text(
                                slide.subtitle,
                                textAlign: TextAlign.center,
                                style: TextStyle(
                                  color: state.isDarkMode
                                      ? WheelixColors.darkText
                                          .withValues(alpha: 0.75)
                                      : WheelixColors.lightMuted,
                                  fontSize: 15,
                                  height: 1.45,
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 0, 20, 28),
                    child: Column(
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: List.generate(
                            _slides.length,
                            (i) => Container(
                              width: 12,
                              height: 12,
                              margin: const EdgeInsets.symmetric(horizontal: 6),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: i == _index
                                    ? WheelixColors.accent
                                    : WheelixColors.lightMuted,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 22),
                        SizedBox(
                          width: double.infinity,
                          height: 54,
                          child: ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: WheelixColors.accent,
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                            ),
                            onPressed: () => _next(state),
                            child: Text(
                              _slides[_index].button,
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
