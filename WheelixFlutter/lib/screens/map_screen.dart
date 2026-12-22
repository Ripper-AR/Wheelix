import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../models/marketplace_models.dart';
import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';
import 'order_screen.dart';

class MapScreen extends StatefulWidget {
  const MapScreen({super.key});

  @override
  State<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends State<MapScreen> {
  String? _selectedBranchId;
  String? _selectedServiceId;

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    final pins = <({ShopModel shop, BranchModel branch})>[];
    for (final s in state.shops) {
      for (final b in s.branches) {
        pins.add((shop: s, branch: b));
      }
    }

    final selectedPin = _selectedBranchId == null
        ? null
        : pins.cast<({ShopModel shop, BranchModel branch})?>().firstWhere(
              (p) => p?.branch.id == _selectedBranchId,
              orElse: () => null,
            );

    return Scaffold(
      backgroundColor: const Color(0xFFEAF0F6),
      body: LayoutBuilder(
        builder: (context, constraints) {
          final mapWidth = constraints.maxWidth;
          final mapHeight = constraints.maxHeight;

          // Compute dynamic bounds from pins with safe padding so pins never hide under top/bottom bars
          final lats = <double>[];
          final lngs = <double>[];
          for (var i = 0; i < pins.length; i++) {
            final b = pins[i].branch;
            lats.add(b.latitude ?? (30.03 + (i % 3) * 0.03));
            lngs.add(b.longitude ?? (31.20 + (i % 4) * 0.05));
          }

          final minLat = lats.isEmpty ? 29.90 : lats.reduce(math.min);
          final maxLat = lats.isEmpty ? 30.15 : lats.reduce(math.max);
          final minLng = lngs.isEmpty ? 31.15 : lngs.reduce(math.min);
          final maxLng = lngs.isEmpty ? 31.38 : lngs.reduce(math.max);
          final latSpan = math.max(0.05, maxLat - minLat);
          final lngSpan = math.max(0.05, maxLng - minLng);

          return Stack(
            fit: StackFit.expand,
            children: [
              // Full-screen stylized map background
              Positioned.fill(
                child: CustomPaint(
                  size: Size(mapWidth, mapHeight),
                  painter: _MapGridPainter(),
                ),
              ),

              // Pins plotted cleanly across the visible safe canvas
              ...pins.asMap().entries.map((entry) {
                final i = entry.key;
                final p = entry.value;
                final lat = lats[i];
                final lng = lngs[i];

                final nx = ((lng - minLng) / lngSpan).clamp(0.0, 1.0);
                final ny = (1.0 - (lat - minLat) / latSpan).clamp(0.0, 1.0);

                // Keep pins clear of top search bar (~105px) and bottom branch strip (~140px)
                final left = (48 + nx * (mapWidth - 130))
                    .clamp(16.0, math.max(16.0, mapWidth - 120))
                    .toDouble();
                final top = (112 + ny * (mapHeight - 280))
                    .clamp(108.0, math.max(108.0, mapHeight - 190))
                    .toDouble();
                final isSelected = p.branch.id == _selectedBranchId;

                return Positioned(
                  left: left,
                  top: top,
                  child: GestureDetector(
                    onTap: () => setState(() {
                      _selectedBranchId = p.branch.id;
                      _selectedServiceId = null;
                    }),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? WheelixColors.accent
                                : Colors.white,
                            borderRadius: BorderRadius.circular(10),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.14),
                                blurRadius: 8,
                                offset: const Offset(0, 2),
                              ),
                            ],
                          ),
                          child: Text(
                            p.shop.name,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: isSelected
                                  ? Colors.white
                                  : const Color(0xFF1D1F28),
                            ),
                          ),
                        ),
                        Icon(
                          Icons.location_on_rounded,
                          size: isSelected ? 40 : 34,
                          color: isSelected
                              ? WheelixColors.accent
                              : WheelixColors.ctaRed,
                        ),
                      ],
                    ),
                  ),
                );
              }),

              // Empty state if no approved branches
              if (pins.isEmpty)
                Center(
                  child: Container(
                    padding: const EdgeInsets.all(20),
                    margin: const EdgeInsets.symmetric(horizontal: 24),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: const Color(0xFFE1E6F2)),
                    ),
                    child: const Text(
                      'No approved shop branches to display yet.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: Color(0xFF161925),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),

              // Top floating bar
              Positioned(
                top: 0,
                left: 0,
                right: 0,
                child: SafeArea(
                  bottom: false,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 8),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.96),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: const Color(0xFFE1E6F2)),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withValues(alpha: 0.08),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Row(
                        children: [
                          _barIcon(Icons.arrow_back,
                              () => Navigator.of(context).pop()),
                          const SizedBox(width: 10),
                          const Expanded(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Shops Map',
                                  style: TextStyle(
                                    color: Color(0xFF161925),
                                    fontSize: 16,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                Text(
                                  'Tap any pin to view station details',
                                  style: TextStyle(
                                    color: Color(0xFF6B7080),
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          _barIcon(Icons.refresh_rounded, () {
                            setState(() {
                              _selectedBranchId = null;
                              _selectedServiceId = null;
                            });
                            state.loadCatalog();
                          }),
                        ],
                      ),
                    ),
                  ),
                ),
              ),

              // Bottom quick-select branch carousel
              if (pins.isNotEmpty && selectedPin == null)
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: 20,
                  child: SafeArea(
                    top: false,
                    child: SizedBox(
                      height: 86,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        itemCount: pins.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 10),
                        itemBuilder: (context, idx) {
                          final p = pins[idx];
                          return GestureDetector(
                            onTap: () => setState(() {
                              _selectedBranchId = p.branch.id;
                              _selectedServiceId = null;
                            }),
                            child: Container(
                              width: 228,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.circular(16),
                                border: Border.all(
                                    color: const Color(0xFFE1E6F2)),
                                boxShadow: [
                                  BoxShadow(
                                    color:
                                        Colors.black.withValues(alpha: 0.10),
                                    blurRadius: 10,
                                    offset: const Offset(0, 4),
                                  ),
                                ],
                              ),
                              child: Row(
                                children: [
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(10),
                                    child: Image.asset(
                                      p.shop.imageAsset,
                                      width: 58,
                                      height: 58,
                                      fit: BoxFit.cover,
                                    ),
                                  ),
                                  const SizedBox(width: 10),
                                  Expanded(
                                    child: Column(
                                      mainAxisAlignment:
                                          MainAxisAlignment.center,
                                      crossAxisAlignment:
                                          CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          p.shop.name,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            color: Color(0xFF161925),
                                            fontSize: 13,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          p.branch.name,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(
                                            color: Color(0xFF6B7080),
                                            fontSize: 11,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                        const SizedBox(height: 3),
                                        Row(
                                          children: [
                                            const Icon(Icons.star_rounded,
                                                size: 13,
                                                color: WheelixColors.star),
                                            const SizedBox(width: 3),
                                            Text(
                                              p.shop.ratingAvg
                                                  .toStringAsFixed(1),
                                              style: const TextStyle(
                                                color: Color(0xFF161925),
                                                fontSize: 11,
                                                fontWeight: FontWeight.w700,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ),
                ),

              // Pin detail modal card
              if (selectedPin != null)
                Positioned.fill(
                  child: GestureDetector(
                    onTap: () => setState(() {
                      _selectedBranchId = null;
                      _selectedServiceId = null;
                    }),
                    child: Container(
                      color: const Color(0xFF0C0F19).withValues(alpha: 0.38),
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      alignment: Alignment.center,
                      child: GestureDetector(
                        onTap: () {},
                        child: Container(
                          width: double.infinity,
                          constraints: const BoxConstraints(maxWidth: 380),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(22),
                            border: Border.all(color: const Color(0xFFEBEEF6)),
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(14),
                                child: Image.asset(
                                  selectedPin.shop.imageAsset,
                                  height: 120,
                                  width: double.infinity,
                                  fit: BoxFit.cover,
                                ),
                              ),
                              const SizedBox(height: 10),
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      selectedPin.shop.name,
                                      style: const TextStyle(
                                        color: Color(0xFF1B1E2A),
                                        fontSize: 22,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 8, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFFFF8EA),
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: Row(
                                      children: [
                                        const Icon(Icons.star_rounded,
                                            size: 14,
                                            color: WheelixColors.star),
                                        const SizedBox(width: 4),
                                        Text(
                                          selectedPin.shop.ratingAvg
                                              .toStringAsFixed(1),
                                          style: const TextStyle(
                                            color: Color(0xFFA06B06),
                                            fontSize: 13,
                                            fontWeight: FontWeight.w800,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  const Icon(Icons.location_on_outlined,
                                      size: 14, color: Color(0xFF9AA0AE)),
                                  const SizedBox(width: 4),
                                  Expanded(
                                    child: Text(
                                      selectedPin.branch.address,
                                      style: const TextStyle(
                                        color: Color(0xFF7B8292),
                                        fontSize: 13,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              if (selectedPin.shop.description != null) ...[
                                const SizedBox(height: 8),
                                Text(
                                  selectedPin.shop.description!,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    color: Color(0xFF727A8C),
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                              const SizedBox(height: 10),
                              const Text(
                                'Services',
                                style: TextStyle(
                                  color: Color(0xFF2C3040),
                                  fontSize: 13,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: selectedPin.shop.services
                                    .take(4)
                                    .map((sv) {
                                  final active = _selectedServiceId == sv.id;
                                  return GestureDetector(
                                    onTap: () => setState(
                                        () => _selectedServiceId = sv.id),
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 10, vertical: 8),
                                      decoration: BoxDecoration(
                                        color: active
                                            ? WheelixColors.ctaRed
                                            : const Color(0xFFE8ECFF),
                                        borderRadius: BorderRadius.circular(11),
                                      ),
                                      child: Text(
                                        '${sv.title} (${sv.price.toStringAsFixed(0)} EGP)',
                                        style: TextStyle(
                                          fontSize: 12,
                                          fontWeight: FontWeight.w700,
                                          color: active
                                              ? Colors.white
                                              : const Color(0xFF4A5171),
                                        ),
                                      ),
                                    ),
                                  );
                                }).toList(),
                              ),
                              const SizedBox(height: 14),
                              SizedBox(
                                width: double.infinity,
                                height: 46,
                                child: ElevatedButton(
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: const Color(0xFFA20A07),
                                    foregroundColor: Colors.white,
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(13),
                                    ),
                                  ),
                                  onPressed: _selectedServiceId == null
                                      ? null
                                      : () {
                                          final chosen = selectedPin
                                              .shop.services
                                              .firstWhere((s) =>
                                                  s.id == _selectedServiceId);
                                          state.setCart(
                                            CartSelection(
                                              shopId: selectedPin.shop.id,
                                              shopName: selectedPin.shop.name,
                                              branchId: selectedPin.branch.id,
                                              branchName:
                                                  selectedPin.branch.name,
                                              branchAddress:
                                                  selectedPin.branch.address,
                                              items: [chosen],
                                            ),
                                          );
                                          Navigator.of(context).push(
                                            MaterialPageRoute(
                                              builder: (_) =>
                                                  const OrderScreen(),
                                            ),
                                          );
                                        },
                                  child: Text(
                                    _selectedServiceId == null
                                        ? 'Choose a service to book'
                                        : 'Book Now',
                                    style: const TextStyle(
                                      fontSize: 15,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }

  Widget _barIcon(IconData icon, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: const Color(0xFFF4F6FC),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(icon, size: 20, color: const Color(0xFF1D1F28)),
      ),
    );
  }
}

class _MapGridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final bg = Paint()..color = const Color(0xFFEAF0F6);
    canvas.drawRect(Offset.zero & size, bg);

    // Subtle parks / districts
    final park = Paint()..color = const Color(0xFFD8EBDC);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.08, size.height * 0.22,
            size.width * 0.22, size.height * 0.14),
        const Radius.circular(18),
      ),
      park,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.65, size.height * 0.56,
            size.width * 0.26, size.height * 0.16),
        const Radius.circular(18),
      ),
      park,
    );

    // Road grid
    final road = Paint()
      ..color = Colors.white.withValues(alpha: 0.92)
      ..strokeWidth = 7;
    final minorRoad = Paint()
      ..color = Colors.white.withValues(alpha: 0.6)
      ..strokeWidth = 2.5;
    for (var i = 1; i < 10; i++) {
      final y = size.height * i / 10;
      canvas.drawLine(Offset(0, y), Offset(size.width, y + 14),
          i.isEven ? road : minorRoad);
    }
    for (var i = 1; i < 7; i++) {
      final x = size.width * i / 7;
      canvas.drawLine(Offset(x, 0), Offset(x - 14, size.height),
          i.isEven ? road : minorRoad);
    }

    // Stylized Nile river curve
    final nile = Paint()
      ..color = const Color(0xFFBDD8EE)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 28
      ..strokeCap = StrokeCap.round;
    final path = Path()
      ..moveTo(size.width * 0.44, 0)
      ..cubicTo(
        size.width * 0.52,
        size.height * 0.30,
        size.width * 0.35,
        size.height * 0.65,
        size.width * 0.46,
        size.height,
      );
    canvas.drawPath(path, nile);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
