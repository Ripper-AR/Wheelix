import 'package:flutter/material.dart';

import '../../theme/wheelix_theme.dart';

class ShopEmployeesScreen extends StatelessWidget {
  const ShopEmployeesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: WheelixColors.warmCream,
      body: SafeArea(
        child: Stack(
          children: [
            Positioned(
              top: 14,
              left: 20,
              child: GestureDetector(
                onTap: () => Navigator.of(context).pop(),
                child: Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFE9DCD5)),
                  ),
                  child: const Icon(
                    Icons.arrow_back_outlined,
                    size: 20,
                    color: Color(0xFF8E3525),
                  ),
                ),
              ),
            ),
            Center(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 72,
                      height: 72,
                      decoration: BoxDecoration(
                        color: const Color(0xFFFAF1EB),
                        borderRadius: BorderRadius.circular(22),
                      ),
                      child: const Icon(
                        Icons.people_outline,
                        size: 32,
                        color: Color(0xFF8E3525),
                      ),
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'Employees',
                      style: TextStyle(
                        fontSize: 24,
                        color: WheelixColors.warmDarkText,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'This screen is ready for your employee management content.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        fontSize: 14,
                        color: Color(0xFF7A6C66),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
