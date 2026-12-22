import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../models/marketplace_models.dart';
import '../state/app_state.dart';
import '../theme/wheelix_theme.dart';

class OrderScreen extends StatefulWidget {
  const OrderScreen({super.key});

  @override
  State<OrderScreen> createState() => _OrderScreenState();
}

class _OrderScreenState extends State<OrderScreen> {
  int _step = 1; // 1: Date & Time, 2: Review & Confirm (Cash), 3: Success
  DateTime _selectedDate = DateTime.now().add(const Duration(days: 1));
  String? _selectedTime = '10:30 AM';
  final _vehicleCtrl = TextEditingController();
  final _colorCtrl = TextEditingController();
  bool _submitting = false;
  BookingRecord? _created;
  String? _qrToken;

  static const _slots = [
    '9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM',
    '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
    '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM',
    '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM',
    '5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM',
    '7:00 PM', '7:30 PM', '8:00 PM',
  ];

  @override
  void dispose() {
    _vehicleCtrl.dispose();
    _colorCtrl.dispose();
    super.dispose();
  }

  Future<void> _confirmBooking(AppState state) async {
    final cart = state.cart;
    if (cart == null || _selectedTime == null) return;
    setState(() => _submitting = true);
    try {
      final dateStr = DateFormat('yyyy-MM-dd').format(_selectedDate);
      final record = await state.createBooking(
        selection: cart,
        date: dateStr,
        time: _selectedTime!,
        vehicleModel: _vehicleCtrl.text.trim(),
        vehicleColor: _colorCtrl.text.trim(),
      );
      try {
        final raw = await Supabase.instance.client
            .rpc('issue_booking_qr', params: {'p_booking_id': record.id});
        if (raw is List && raw.isNotEmpty) {
          _qrToken = (raw.first as Map)['token'] as String?;
        }
      } catch (_) {
        // Booking remains valid even if the optional QR migration is not applied.
      }
      if (!mounted) return;
      setState(() {
        _created = record;
        _step = 3;
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Booking failed: $e')));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = WheelixScope.of(context);
    final cart = state.cart;

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back, color: Color(0xFF111111)),
          onPressed: () {
            if (_step == 2) {
              setState(() => _step = 1);
            } else {
              Navigator.of(context).pop();
            }
          },
        ),
        title: Text(
          _step == 1
              ? 'Choose Date & Time'
              : _step == 2
                  ? 'Order Summary'
                  : 'Confirmed',
          style: const TextStyle(
            color: Color(0xFF111111),
            fontSize: 18,
            fontWeight: FontWeight.w800,
          ),
        ),
      ),
      body: _step == 1
          ? _buildStep1(cart)
          : _step == 2
              ? _buildStep2(state, cart)
              : _buildSuccess(state),
    );
  }

  Widget _buildStep1(CartSelection? cart) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Container(
          decoration: BoxDecoration(
            color: const Color(0xFFFAF6F3),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: WheelixColors.lightBorder),
          ),
          child: CalendarDatePicker(
            initialDate: _selectedDate,
            firstDate: DateTime.now(),
            lastDate: DateTime.now().add(const Duration(days: 90)),
            onDateChanged: (d) => setState(() => _selectedDate = d),
          ),
        ),
        const SizedBox(height: 20),
        const Text(
          'Time',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: _slots.map((slot) {
            final selected = _selectedTime == slot;
            return GestureDetector(
              onTap: () => setState(() => _selectedTime = slot),
              child: Container(
                width: 96,
                padding: const EdgeInsets.symmetric(vertical: 11),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: selected
                      ? const Color(0xFF8B0000)
                      : const Color(0xFFF5F5F5),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  slot,
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: selected ? Colors.white : const Color(0xFF222222),
                  ),
                ),
              ),
            );
          }).toList(),
        ),
        const SizedBox(height: 24),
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
            onPressed: (_selectedTime == null || cart == null)
                ? null
                : () => setState(() => _step = 2),
            child: Text(
              'Continue for ${_selectedTime ?? ""}',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildStep2(AppState state, CartSelection? cart) {
    if (cart == null) {
      return const Center(child: Text('No services selected.'));
    }
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Text(
          cart.shopName,
          style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
        ),
        Text(
          '${cart.branchName} · ${DateFormat('EEE, d MMM yyyy').format(_selectedDate)} at $_selectedTime',
          style: const TextStyle(color: WheelixColors.lightMuted),
        ),
        const SizedBox(height: 18),
        _infoRow('Your Name', state.displayName),
        if (state.displayPhone.isNotEmpty)
          _infoRow('Phone', state.displayPhone),
        const SizedBox(height: 12),
        TextField(
          controller: _vehicleCtrl,
          decoration: InputDecoration(
            labelText: 'Car Model (e.g. Toyota Corolla)',
            filled: true,
            fillColor: const Color(0xFFFAF6F3),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: WheelixColors.lightBorder),
            ),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _colorCtrl,
          decoration: InputDecoration(
            labelText: 'Car Color',
            filled: true,
            fillColor: const Color(0xFFFAF6F3),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: WheelixColors.lightBorder),
            ),
          ),
        ),
        const Divider(height: 32),
        const Text(
          'Payment summary',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        ...cart.items.map(
          (i) => _infoRow(i.title, '${i.price.toStringAsFixed(0)} EGP'),
        ),
        const Divider(height: 22),
        _infoRow(
          'Total amount',
          '${cart.totalPrice.toStringAsFixed(0)} EGP',
          bold: true,
        ),
        const SizedBox(height: 18),
        const Text(
          'Payment method',
          style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFFFAF6F3),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: WheelixColors.accent),
          ),
          child: const Row(
            children: [
              Icon(Icons.payments_outlined, color: WheelixColors.accent),
              SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Cash at Shop',
                      style: TextStyle(fontWeight: FontWeight.w800),
                    ),
                    Text(
                      'Pay in EGP when you arrive. Card checkout coming soon via Paymob/Fawry.',
                      style: TextStyle(
                        fontSize: 12,
                        color: WheelixColors.lightMuted,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(Icons.check_circle, color: WheelixColors.accent),
            ],
          ),
        ),
        const SizedBox(height: 24),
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
            onPressed: _submitting ? null : () => _confirmBooking(state),
            child: Text(
              _submitting
                  ? 'Confirming...'
                  : 'Confirm Booking · ${cart.totalPrice.toStringAsFixed(0)} EGP',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildSuccess(AppState state) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.check_circle,
                size: 84, color: WheelixColors.success),
            const SizedBox(height: 14),
            const Text(
              'Booking Confirmed!',
              style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800),
            ),
            if (_created != null) ...[
              const SizedBox(height: 8),
              Text(
                'Reference: ${_created!.referenceCode}',
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  color: WheelixColors.accent,
                ),
              ),
              if (_qrToken != null) ...[
                const SizedBox(height: 16),
                const Text('Show this QR at the shop',
                    style: TextStyle(fontWeight: FontWeight.w800)),
                const SizedBox(height: 8),
                QrImageView(
                  data: _qrToken!,
                  size: 168,
                  backgroundColor: Colors.white,
                ),
              ],
              const SizedBox(height: 6),
              Text(
                '${_created!.shopName} · ${_created!.scheduledDate} at ${_created!.scheduledTime}\nPay ${_created!.totalPrice.toStringAsFixed(0)} EGP cash at the shop.',
                textAlign: TextAlign.center,
                style: const TextStyle(color: WheelixColors.lightMuted),
              ),
            ],
            const SizedBox(height: 26),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: WheelixColors.accent,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14),
                  ),
                ),
                onPressed: () {
                  state.navigateToTab(0);
                  Navigator.of(context).pop();
                },
                child: const Text(
                  'Back to Home',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _infoRow(String label, String value, {bool bold = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              fontWeight: bold ? FontWeight.w800 : FontWeight.w500,
              color: bold ? const Color(0xFF111111) : WheelixColors.lightMuted,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontWeight: bold ? FontWeight.w800 : FontWeight.w700,
              color: const Color(0xFF111111),
            ),
          ),
        ],
      ),
    );
  }
}
