import 'package:flutter/material.dart';

class WheelixColors {
  WheelixColors._();

  // Brand accents (identical to Expo app)
  static const Color accent = Color(0xFFA33622);
  static const Color accentLight = Color(0xFFBB402B);
  static const Color ctaRed = Color(0xFFE23744);
  static const Color star = Color(0xFFF5A623);
  static const Color drawerDark = Color(0xFF812919);
  static const Color drawerLight = Color(0xFF913622);

  // Dark palette
  static const Color darkBg1 = Color(0xFF13131B);
  static const Color darkBg2 = Color(0xFF191923);
  static const Color darkBg3 = Color(0xFF25252D);
  static const Color darkSurface = Color(0xFF20202B);
  static const Color darkSurfaceAlt = Color(0xFF191923);
  static const Color darkBorder = Color(0xFF393944);
  static const Color darkText = Color(0xFFF7F8FC);
  static const Color darkMuted = Color(0xFFAAAAB4);
  static const Color darkServiceText = Color(0xFFD0D0D8);
  static const Color navInactive = Color(0xFFB8B8C0);

  // Light palette
  static const Color lightBg1 = Color(0xFFFFFFFF);
  static const Color lightBg2 = Color(0xFFFAF6F3);
  static const Color lightBg3 = Color(0xFFF3F4F8);
  static const Color warmCream = Color(0xFFFFF8F3);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceAlt = Color(0xFFFAF6F3);
  static const Color lightBorder = Color(0xFFF0E8E3);
  static const Color lightInputBorder = Color(0xFFEFE6E0);
  static const Color lightText = Color(0xFF13131B);
  static const Color warmDarkText = Color(0xFF221B18);
  static const Color lightMuted = Color(0xFF786A63);
  static const Color lightPlaceholder = Color(0xFF9B8D85);
  static const Color lightServiceText = Color(0xFF55515A);

  // Splash gradient
  static const Color splash1 = Color(0xFF31405A);
  static const Color splash2 = Color(0xFF3F5170);
  static const Color splash3 = Color(0xFF576D90);

  // Status badges
  static const Color success = Color(0xFF2F855A);
  static const Color successBg = Color(0xFFD8F9E6);
  static const Color pendingBg = Color(0xFFFFE8A3);
  static const Color pendingText = Color(0xFF7A5A16);
}

class WheelixPalette {
  const WheelixPalette({
    required this.isDark,
    required this.backgroundGradient,
    required this.surface,
    required this.surfaceAlt,
    required this.border,
    required this.text,
    required this.muted,
    required this.serviceText,
    required this.accent,
    required this.drawerBg,
  });

  final bool isDark;
  final List<Color> backgroundGradient;
  final Color surface;
  final Color surfaceAlt;
  final Color border;
  final Color text;
  final Color muted;
  final Color serviceText;
  final Color accent;
  final Color drawerBg;

  static const dark = WheelixPalette(
    isDark: true,
    backgroundGradient: [
      WheelixColors.darkBg1,
      WheelixColors.darkBg2,
      WheelixColors.darkBg3,
    ],
    surface: WheelixColors.darkSurface,
    surfaceAlt: WheelixColors.darkSurfaceAlt,
    border: WheelixColors.darkBorder,
    text: WheelixColors.darkText,
    muted: WheelixColors.darkMuted,
    serviceText: WheelixColors.darkServiceText,
    accent: WheelixColors.accent,
    drawerBg: WheelixColors.drawerDark,
  );

  static const light = WheelixPalette(
    isDark: false,
    backgroundGradient: [
      WheelixColors.lightBg1,
      WheelixColors.lightBg2,
      WheelixColors.lightBg3,
    ],
    surface: WheelixColors.lightSurface,
    surfaceAlt: WheelixColors.lightSurfaceAlt,
    border: WheelixColors.lightBorder,
    text: WheelixColors.lightText,
    muted: WheelixColors.lightMuted,
    serviceText: WheelixColors.lightServiceText,
    accent: WheelixColors.accent,
    drawerBg: WheelixColors.drawerLight,
  );

  static WheelixPalette of(bool isDark) => isDark ? dark : light;
}

class WheelixGlowBlob extends StatelessWidget {
  const WheelixGlowBlob({
    super.key,
    this.top = -110,
    this.right = -80,
    this.left,
    this.bottom,
    this.size = 240,
    this.color = const Color(0x2EA33622),
  });

  final double? top;
  final double? right;
  final double? left;
  final double? bottom;
  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Positioned(
      top: top,
      right: right,
      left: left,
      bottom: bottom,
      child: IgnorePointer(
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: color,
          ),
        ),
      ),
    );
  }
}

class WheelixModeToggle extends StatelessWidget {
  const WheelixModeToggle({
    super.key,
    required this.isDark,
    required this.palette,
    required this.onToggle,
  });

  final bool isDark;
  final WheelixPalette palette;
  final VoidCallback onToggle;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onToggle,
      child: Container(
        height: 40,
        padding: const EdgeInsets.symmetric(horizontal: 10),
        decoration: BoxDecoration(
          color: palette.surface,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: palette.border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              isDark ? Icons.dark_mode_rounded : Icons.wb_sunny_outlined,
              size: 18,
              color: palette.accent,
            ),
            const SizedBox(width: 8),
            Container(
              width: 26,
              height: 15,
              padding: const EdgeInsets.symmetric(horizontal: 2),
              decoration: BoxDecoration(
                color: isDark ? palette.accent : const Color(0xFFD9D4D0),
                borderRadius: BorderRadius.circular(8),
              ),
              alignment: isDark ? Alignment.centerRight : Alignment.centerLeft,
              child: Container(
                width: 11,
                height: 11,
                decoration: const BoxDecoration(
                  color: Colors.white,
                  shape: BoxShape.circle,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
