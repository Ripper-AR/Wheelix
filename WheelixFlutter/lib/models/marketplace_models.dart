class CategoryModel {
  const CategoryModel({
    required this.id,
    required this.slug,
    required this.name,
    required this.icon,
    this.sortOrder = 0,
    this.isActive = true,
  });

  final String id;
  final String slug;
  final String name;
  final String icon;
  final int sortOrder;
  final bool isActive;

  factory CategoryModel.fromJson(Map<String, dynamic> json) => CategoryModel(
    id: json['id'] as String,
    slug: (json['slug'] as String?) ?? '',
    name: json['name'] as String,
    icon: (json['icon'] as String?) ?? '🔧',
    sortOrder: (json['sort_order'] as num?)?.toInt() ?? 0,
    isActive:
        (json['is_visible'] as bool?) ?? (json['is_active'] as bool?) ?? true,
  );
}

class BranchModel {
  const BranchModel({
    required this.id,
    required this.shopId,
    required this.name,
    required this.address,
    this.latitude,
    this.longitude,
    this.capacity = 2,
    this.isActive = true,
  });

  final String id;
  final String shopId;
  final String name;
  final String address;
  final double? latitude;
  final double? longitude;
  final int capacity;
  final bool isActive;

  factory BranchModel.fromJson(Map<String, dynamic> json) => BranchModel(
    id: json['id'] as String,
    shopId: json['shop_id'] as String,
    name: (json['name'] as String?) ?? 'Main Branch',
    address: (json['address'] as String?) ?? 'Cairo, Egypt',
    latitude: json['latitude'] != null
        ? double.tryParse(json['latitude'].toString())
        : null,
    longitude: json['longitude'] != null
        ? double.tryParse(json['longitude'].toString())
        : null,
    capacity: (json['capacity'] as num?)?.toInt() ?? 2,
    isActive: (json['is_active'] as bool?) ?? true,
  );
}

class ServiceItemModel {
  const ServiceItemModel({
    required this.id,
    required this.shopId,
    required this.categoryId,
    this.groupName,
    required this.title,
    this.description,
    this.photoUrl,
    required this.durationMinutes,
    required this.price,
    this.isActive = true,
  });

  final String id;
  final String shopId;
  final String categoryId;
  final String? groupName;
  final String title;
  final String? description;
  final String? photoUrl;
  final int durationMinutes;
  final double price;
  final bool isActive;

  factory ServiceItemModel.fromJson(Map<String, dynamic> json) =>
      ServiceItemModel(
        id: json['id'] as String,
        shopId: json['shop_id'] as String,
        categoryId: json['category_id'] as String,
        groupName: json['group_name'] as String?,
        title: (json['title'] ?? json['name'] ?? 'Service') as String,
        description: json['description'] as String?,
        photoUrl: (json['image_url'] ?? json['photo_url']) as String?,
        durationMinutes: (json['duration_minutes'] as num?)?.toInt() ?? 30,
        price: double.tryParse(json['price'].toString()) ?? 0,
        isActive: (json['is_active'] as bool?) ?? true,
      );
}

class ShopHourModel {
  const ShopHourModel({
    required this.dayOfWeek,
    this.openTime,
    this.closeTime,
    this.isClosed = false,
  });

  final int dayOfWeek;
  final String? openTime;
  final String? closeTime;
  final bool isClosed;

  factory ShopHourModel.fromJson(Map<String, dynamic> json) => ShopHourModel(
    dayOfWeek: (json['day_of_week'] as num).toInt(),
    openTime: json['open_time'] as String?,
    closeTime: json['close_time'] as String?,
    isClosed: (json['is_closed'] as bool?) ?? false,
  );
}

class ShopBreakModel {
  const ShopBreakModel({
    required this.title,
    this.description,
    required this.startTime,
    required this.endTime,
  });

  final String title;
  final String? description;
  final String startTime;
  final String endTime;

  factory ShopBreakModel.fromJson(Map<String, dynamic> json) => ShopBreakModel(
    title: (json['title'] as String?) ?? 'Break',
    description: json['description'] as String?,
    startTime: (json['start_time'] as String?) ?? '12:00',
    endTime: (json['end_time'] as String?) ?? '13:00',
  );
}

class ShopModel {
  const ShopModel({
    required this.id,
    required this.name,
    this.description,
    this.logoUrl,
    this.phone,
    this.ratingAvg = 5.0,
    this.ratingCount = 0,
    this.status = 'approved',
    this.imageAsset = 'assets/home/1.jpg',
    this.branches = const [],
    this.services = const [],
    this.hours = const [],
    this.breaks = const [],
  });

  final String id;
  final String name;
  final String? description;
  final String? logoUrl;
  final String? phone;
  final double ratingAvg;
  final int ratingCount;
  final String status;
  final String imageAsset;
  final List<BranchModel> branches;
  final List<ServiceItemModel> services;
  final List<ShopHourModel> hours;
  final List<ShopBreakModel> breaks;
}

class FavoriteEntry {
  const FavoriteEntry({
    required this.branchId,
    required this.shopId,
    required this.shopName,
    required this.location,
    required this.rating,
    required this.imageAsset,
    this.imageUrl,
  });

  final String branchId;
  final String shopId;
  final String shopName;
  final String location;
  final double rating;
  final String imageAsset;
  final String? imageUrl;
}

class CartSelection {
  const CartSelection({
    required this.shopId,
    required this.shopName,
    required this.branchId,
    required this.branchName,
    required this.branchAddress,
    required this.items,
  });

  final String shopId;
  final String shopName;
  final String branchId;
  final String branchName;
  final String branchAddress;
  final List<ServiceItemModel> items;

  double get totalPrice => items.fold(0, (sum, i) => sum + i.price);
  int get totalMinutes => items.fold(0, (sum, i) => sum + i.durationMinutes);
}

class BookingRecord {
  const BookingRecord({
    required this.id,
    required this.referenceCode,
    required this.shopName,
    required this.branchName,
    required this.scheduledDate,
    required this.scheduledTime,
    required this.status,
    required this.totalPrice,
    required this.itemTitles,
    this.vehicleModel,
    this.vehicleColor,
  });

  final String id;
  final String referenceCode;
  final String shopName;
  final String branchName;
  final String scheduledDate;
  final String scheduledTime;
  final String status;
  final double totalPrice;
  final List<String> itemTitles;
  final String? vehicleModel;
  final String? vehicleColor;
}

// Seeded Cairo/Giza preview data matching the documentation (5 car-care categories, approved shops)
const kDemoCategories = <CategoryModel>[
  CategoryModel(
    id: 'cat-tires',
    slug: 'tires',
    name: 'Tires',
    icon: '🔘',
    sortOrder: 0,
  ),
  CategoryModel(
    id: 'cat-cleaning',
    slug: 'cleaning',
    name: 'Cleaning',
    icon: '🧼',
    sortOrder: 1,
  ),
  CategoryModel(
    id: 'cat-glass',
    slug: 'glass',
    name: 'Glass Repair',
    icon: '💎',
    sortOrder: 2,
  ),
  CategoryModel(
    id: 'cat-painting',
    slug: 'painting',
    name: 'Painting',
    icon: '🎨',
    sortOrder: 3,
  ),
  CategoryModel(
    id: 'cat-electrical',
    slug: 'electrical',
    name: 'Electrical & Charging',
    icon: '⚡',
    sortOrder: 4,
  ),
];

const kDemoShops = <ShopModel>[
  ShopModel(
    id: 'shop-pakde',
    name: 'Pak De Station',
    description:
        'Careful interior and exterior car care, wax protection, and detailing across Cairo.',
    phone: '0122 333 4455',
    ratingAvg: 4.9,
    ratingCount: 42,
    imageAsset: 'assets/home/1.jpg',
    branches: [
      BranchModel(
        id: 'br-pakde-nasr',
        shopId: 'shop-pakde',
        name: 'Nasr City',
        address: 'Abbas El Akkad St, Nasr City, Cairo',
        latitude: 30.0561,
        longitude: 31.3301,
        capacity: 4,
      ),
      BranchModel(
        id: 'br-pakde-maadi',
        shopId: 'shop-pakde',
        name: 'Maadi',
        address: 'Road 9, Maadi, Cairo',
        latitude: 29.9602,
        longitude: 31.2569,
        capacity: 3,
      ),
    ],
    services: [
      ServiceItemModel(
        id: 'sv-1',
        shopId: 'shop-pakde',
        categoryId: 'cat-cleaning',
        title: 'Quick Wash',
        description: 'Fast exterior wash and cabin vacuum.',
        durationMinutes: 30,
        price: 150,
      ),
      ServiceItemModel(
        id: 'sv-2',
        shopId: 'shop-pakde',
        categoryId: 'cat-cleaning',
        title: 'Premium Wash + Wax',
        description: 'Hand wash with protective wax finish.',
        durationMinutes: 90,
        price: 320,
      ),
      ServiceItemModel(
        id: 'sv-3',
        shopId: 'shop-pakde',
        categoryId: 'cat-cleaning',
        title: 'Interior Detailing',
        description: 'Deep cleaning for seats, carpets, and trim.',
        durationMinutes: 120,
        price: 420,
      ),
    ],
    hours: [
      ShopHourModel(dayOfWeek: 0, openTime: '09:00', closeTime: '21:00'),
      ShopHourModel(dayOfWeek: 1, openTime: '09:00', closeTime: '21:00'),
      ShopHourModel(dayOfWeek: 2, openTime: '09:00', closeTime: '21:00'),
      ShopHourModel(dayOfWeek: 3, openTime: '09:00', closeTime: '21:00'),
      ShopHourModel(dayOfWeek: 4, openTime: '09:00', closeTime: '22:00'),
      ShopHourModel(dayOfWeek: 5, openTime: '13:00', closeTime: '22:00'),
      ShopHourModel(dayOfWeek: 6, openTime: '09:00', closeTime: '21:00'),
    ],
    breaks: [
      ShopBreakModel(
        title: 'Lunch Break',
        startTime: '13:00',
        endTime: '13:45',
      ),
    ],
  ),
  ShopModel(
    id: 'shop-autoshine',
    name: 'Auto Shine Pro',
    description:
        'Exterior deep clean and paint protection specialists in Heliopolis.',
    phone: '0111 222 3344',
    ratingAvg: 4.8,
    ratingCount: 28,
    imageAsset: 'assets/home/2.jpg',
    branches: [
      BranchModel(
        id: 'br-autoshine-hel',
        shopId: 'shop-autoshine',
        name: 'Heliopolis',
        address: 'Korba, Heliopolis, Cairo',
        latitude: 30.0911,
        longitude: 31.3248,
        capacity: 3,
      ),
    ],
    services: [
      ServiceItemModel(
        id: 'sv-4',
        shopId: 'shop-autoshine',
        categoryId: 'cat-cleaning',
        title: 'Exterior Deep Clean',
        description: 'Foam bath, wheel detail, and hand polish.',
        durationMinutes: 60,
        price: 250,
      ),
      ServiceItemModel(
        id: 'sv-5',
        shopId: 'shop-autoshine',
        categoryId: 'cat-painting',
        title: 'Spot Paint Repair',
        description: 'Color-matched scratch and panel touch-up.',
        durationMinutes: 180,
        price: 1200,
      ),
    ],
  ),
  ShopModel(
    id: 'shop-clearview',
    name: 'ClearView Glass',
    description:
        'Trusted windscreen chip repair and window replacement in Dokki, Giza.',
    phone: '0155 444 5566',
    ratingAvg: 4.7,
    ratingCount: 19,
    imageAsset: 'assets/home/3.jpg',
    branches: [
      BranchModel(
        id: 'br-clearview-dokki',
        shopId: 'shop-clearview',
        name: 'Dokki',
        address: 'Tahrir St, Dokki, Giza',
        latitude: 30.0385,
        longitude: 31.2119,
        capacity: 2,
      ),
    ],
    services: [
      ServiceItemModel(
        id: 'sv-6',
        shopId: 'shop-clearview',
        categoryId: 'cat-glass',
        title: 'Windscreen Repair',
        description: 'Stop small chips and cracks before they spread.',
        durationMinutes: 60,
        price: 450,
      ),
      ServiceItemModel(
        id: 'sv-7',
        shopId: 'shop-clearview',
        categoryId: 'cat-glass',
        title: 'Window Replacement',
        description: 'Factory-grade glass installation and seal check.',
        durationMinutes: 120,
        price: 900,
      ),
    ],
  ),
  ShopModel(
    id: 'shop-primetire',
    name: 'Prime Tire Center',
    description:
        'Tire fitting, wheel balancing, and fast puncture repair in Zamalek.',
    phone: '0100 555 6677',
    ratingAvg: 4.8,
    ratingCount: 35,
    imageAsset: 'assets/home/4.jpg',
    branches: [
      BranchModel(
        id: 'br-primetire-zam',
        shopId: 'shop-primetire',
        name: 'Zamalek',
        address: '26th of July St, Zamalek, Cairo',
        latitude: 30.0609,
        longitude: 31.2197,
        capacity: 4,
      ),
    ],
    services: [
      ServiceItemModel(
        id: 'sv-8',
        shopId: 'shop-primetire',
        categoryId: 'cat-tires',
        title: 'Tire Fitting',
        description: 'Professional mounting and safety inspection.',
        durationMinutes: 40,
        price: 200,
      ),
      ServiceItemModel(
        id: 'sv-9',
        shopId: 'shop-primetire',
        categoryId: 'cat-tires',
        title: 'Wheel Balancing',
        description: 'Computerized balancing for a smooth drive.',
        durationMinutes: 30,
        price: 150,
      ),
      ServiceItemModel(
        id: 'sv-10',
        shopId: 'shop-primetire',
        categoryId: 'cat-tires',
        title: 'Puncture Repair',
        description: 'Quick patch and pressure calibration.',
        durationMinutes: 20,
        price: 80,
      ),
    ],
  ),
  ShopModel(
    id: 'shop-zibra',
    name: 'Zibra Electric Hub',
    description:
        'Battery diagnostics, charging checks, and auto electrical service.',
    phone: '0109 888 7766',
    ratingAvg: 4.9,
    ratingCount: 24,
    imageAsset: 'assets/home/5.jpg',
    branches: [
      BranchModel(
        id: 'br-zibra-alex',
        shopId: 'shop-zibra',
        name: 'Smouha',
        address: 'Fawzy Moaz St, Smouha, Alexandria',
        latitude: 31.2156,
        longitude: 29.9553,
        capacity: 2,
      ),
    ],
    services: [
      ServiceItemModel(
        id: 'sv-11',
        shopId: 'shop-zibra',
        categoryId: 'cat-electrical',
        title: 'Battery Diagnostics',
        description: 'Full battery health and alternator test.',
        durationMinutes: 45,
        price: 300,
      ),
      ServiceItemModel(
        id: 'sv-12',
        shopId: 'shop-zibra',
        categoryId: 'cat-electrical',
        title: 'Charging Port Check',
        description: 'Inspect wiring, fuses, and EV charging port.',
        durationMinutes: 40,
        price: 250,
      ),
    ],
  ),
];
