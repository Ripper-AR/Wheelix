import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class ShopServicesScreen extends StatefulWidget {
  const ShopServicesScreen({super.key});
  @override
  State<ShopServicesScreen> createState() => _ShopServicesScreenState();
}

class _ShopServicesScreenState extends State<ShopServicesScreen> {
  List<Map<String, dynamic>> services = [];
  bool loading = true;
  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() => loading = true);
    final client = Supabase.instance.client;
    final shops = List<Map<String, dynamic>>.from(
      await client
          .from('shops')
          .select('id')
          .eq('owner_id', client.auth.currentUser!.id),
    );
    final ids = shops.map((shop) => shop['id']).toList();
    services = ids.isEmpty
        ? []
        : List<Map<String, dynamic>>.from(
            await client
                .from('services')
                .select('id,title,name,price,duration_minutes')
                .inFilter('shop_id', ids),
          );
    if (mounted) setState(() => loading = false);
  }
  Future<void> addService() async {
    final title = TextEditingController();
    final price = TextEditingController();
    final duration = TextEditingController(text: '30');
    final save = await showDialog<bool>(context: context, builder: (context) => AlertDialog(
      title: const Text('Add service'),
      content: Column(mainAxisSize: MainAxisSize.min, children: [
        TextField(controller: title, decoration: const InputDecoration(labelText: 'Service name')),
        TextField(controller: price, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Price (EGP)')),
        TextField(controller: duration, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Duration (minutes)')),
      ]),
      actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')), FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save'))],
    ));
    if (save != true || title.text.trim().isEmpty) return;
    final client = Supabase.instance.client;
    final shops = List<Map<String, dynamic>>.from(await client.from('shops').select('id').eq('owner_id', client.auth.currentUser!.id).limit(1));
    final categories = List<Map<String, dynamic>>.from(await client.from('service_categories').select('id').eq('is_visible', true).limit(1));
    if (shops.isEmpty || categories.isEmpty) return;
    await client.from('services').insert({'shop_id': shops.first['id'], 'category_id': categories.first['id'], 'name': title.text.trim(), 'title': title.text.trim(), 'price': num.tryParse(price.text) ?? 0, 'duration_minutes': int.tryParse(duration.text) ?? 30, 'currency': 'EGP', 'is_active': true});
    load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Services')),
      floatingActionButton: FloatingActionButton(onPressed: addService, child: const Icon(Icons.add)),
      body: loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: load,
              child: ListView.builder(
                itemCount: services.length,
                itemBuilder: (_, index) {
                  final service = services[index];
                  return ListTile(
                    title: Text(
                      (service['title'] ?? service['name']).toString(),
                    ),
                    subtitle: Text(
                      'EGP ${service['price']} · ${service['duration_minutes']} min',
                    ),
                    trailing: IconButton(
                      icon: const Icon(Icons.delete_outline),
                      onPressed: () async {
                        await Supabase.instance.client
                            .from('services')
                            .delete()
                            .eq('id', service['id']);
                        load();
                      },
                    ),
                  );
                },
              ),
            ),
    );
  }
}
