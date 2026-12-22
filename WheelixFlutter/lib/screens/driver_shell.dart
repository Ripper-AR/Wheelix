import 'package:flutter/material.dart';

import '../state/app_state.dart';
import '../widgets/persistent_bottom_nav.dart';
import 'cart_screen.dart';
import 'home_screen.dart';
import 'profile_screen.dart';
import 'services_screen.dart';
import 'shop_view_screen.dart';

class DriverShell extends StatelessWidget {
  const DriverShell({super.key});

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);

    final pages = [
      const HomeScreen(),
      const ServicesScreen(),
      const ShopViewScreen(),
      const CartScreen(),
      const ProfileScreen(),
    ];

    return Scaffold(
      body: Stack(
        children: [
          IndexedStack(
            index: state.activeTab,
            children: pages,
          ),
          PersistentBottomNav(
            activeIndex: state.activeTab,
            onSelect: (index) => state.navigateToTab(index),
          ),
        ],
      ),
    );
  }
}
