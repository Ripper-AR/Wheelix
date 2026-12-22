import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import '../../theme/wheelix_theme.dart';

class QrCheckinScreen extends StatefulWidget {
  const QrCheckinScreen({super.key});
  @override
  State<QrCheckinScreen> createState() => _QrCheckinScreenState();
}

class _QrCheckinScreenState extends State<QrCheckinScreen> {
  bool _busy = false;
  String? _message;

  Future<void> _verify(String token) async {
    if (_busy || token.isEmpty) return;
    setState(() => _busy = true);
    try {
      final raw = await Supabase.instance.client.rpc(
        'verify_customer_checkin',
        params: {'p_token': token},
      );
      final row = raw is List && raw.isNotEmpty
          ? Map<String, dynamic>.from(raw.first)
          : <String, dynamic>{};
      if (!mounted) return;
      final services = (row['services'] as List? ?? const [])
          .map((s) => (s as Map)['title'])
          .join(', ');
      setState(
        () => _message =
            '${row['customer_name']} checked in\n$services\nEGP ${row['total_price']}',
      );
    } catch (e) {
      if (mounted) setState(() => _message = 'Verification failed: $e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Scan customer QR')),
    body: Column(
      children: [
        Expanded(
          child: MobileScanner(
            onDetect: (capture) {
              final value = capture.barcodes.firstOrNull?.rawValue;
              if (value != null) _verify(value);
            },
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(20),
          child: Text(
            _busy
                ? 'Verifying…'
                : (_message ?? 'Scan the customer booking QR code.'),
            textAlign: TextAlign.center,
            style: const TextStyle(
              fontWeight: FontWeight.w700,
              color: WheelixColors.warmDarkText,
            ),
          ),
        ),
      ],
    ),
  );
}
