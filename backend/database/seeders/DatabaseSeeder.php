<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Models\DeliveryAssignment;
use App\Models\DeliveryMan;
use App\Models\DeliveryZone;
use App\Models\MenuChapter;
use App\Models\MenuItem;
use App\Models\Offer;
use App\Models\OpeningHour;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Models\SetMeal;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $restaurant = Restaurant::updateOrCreate(
            ['slug' => 'shahi-handi'],
            [
                'name' => 'Shahi Handi',
                'tagline' => 'Biryani & Caterer',
                'description' => 'Demo restaurant for the menu-book ordering platform.',
                'phone' => '020 7946 0000',
                'email' => 'hello@shahihandi.test',
                'address' => '1 Demo Street, London',
                'postcode' => 'E1 1AA',
                'is_active' => true,
            ]
        );

        RestaurantSetting::updateOrCreate(
            ['restaurant_id' => $restaurant->id],
            [
                'currency' => 'GBP',
                'timezone' => 'Europe/London',
                'min_order' => 10.00,
                'default_delivery_fee' => 2.99,
                'is_open' => true,
                'accepts_delivery' => true,
                'accepts_pickup' => true,
                'theme_primary' => '#0b3d2e',
                'theme_accent' => '#c9a227',
            ]
        );

        for ($day = 0; $day <= 6; $day++) {
            OpeningHour::updateOrCreate(
                ['restaurant_id' => $restaurant->id, 'day_of_week' => $day],
                ['opens_at' => '11:30:00', 'closes_at' => '23:00:00', 'is_closed' => false]
            );
        }

        DeliveryZone::updateOrCreate(
            ['restaurant_id' => $restaurant->id, 'postcode_prefix' => 'E1'],
            ['name' => 'Local (E1)', 'fee' => 1.99, 'min_order' => 10.00,
                'estimated_minutes' => 35, 'is_active' => true]
        );
        DeliveryZone::updateOrCreate(
            ['restaurant_id' => $restaurant->id, 'postcode_prefix' => 'E2'],
            ['name' => 'Nearby (E2)', 'fee' => 2.99, 'min_order' => 12.00,
                'estimated_minutes' => 45, 'is_active' => true]
        );

        // --- Users (demo passwords: "password" — change before real use) ---
        $admin = User::updateOrCreate(
            ['email' => 'admin@shahihandi.test'],
            ['name' => 'Shahi Handi Owner', 'phone' => '07123456780',
                'password' => Hash::make('password'), 'role' => 'owner',
                'restaurant_id' => $restaurant->id]
        );
        User::updateOrCreate(
            ['email' => 'superadmin@restaurant-pos.test'],
            ['name' => 'Platform Super Admin', 'phone' => '07123456781',
                'password' => Hash::make('password'), 'role' => 'super_admin',
                'restaurant_id' => null]
        );
        $riderUser = User::updateOrCreate(
            ['email' => 'delivery@shahihandi.test'],
            ['name' => 'Demo Delivery Man', 'phone' => '07123456782',
                'password' => Hash::make('password'), 'role' => 'delivery_man',
                'restaurant_id' => $restaurant->id]
        );
        $deliveryMan = DeliveryMan::updateOrCreate(
            ['user_id' => $riderUser->id],
            ['restaurant_id' => $restaurant->id, 'vehicle' => 'Scooter',
                'is_available' => true, 'status' => 'active']
        );
        $customerUser = User::updateOrCreate(
            ['email' => 'customer@shahihandi.test'],
            ['name' => 'Demo Customer', 'phone' => '07123456789',
                'password' => Hash::make('password'), 'role' => 'customer',
                'restaurant_id' => null]
        );
        Customer::updateOrCreate(
            ['user_id' => $customerUser->id],
            ['restaurant_id' => $restaurant->id, 'marketing_opt_in' => true]
        );
        CustomerAddress::updateOrCreate(
            ['user_id' => $customerUser->id, 'label' => 'Home'],
            ['line1' => '10 Demo Road', 'city' => 'London', 'postcode' => 'E1 2BB',
                'is_default' => true]
        );

        // --- Menu book chapters and dishes (realistic UK prices) ---
        $chapters = [];
        foreach ([
            ['Biryani', 'biryani', 'Every pot is sealed with dough and stays on the coals for 45 minutes.'],
            ['With It', 'with-it', 'Salans, raita and sides to complete the table.'],
            ['Sweet and Cold', 'sweet-and-cold', 'Desserts and cold drinks.'],
            ['Combos', 'combos', 'House combinations.'],
            ['Offers', 'offers', 'Current offers.'],
        ] as $i => [$name, $slug, $description]) {
            $chapters[$slug] = MenuChapter::updateOrCreate(
                ['restaurant_id' => $restaurant->id, 'slug' => $slug],
                ['name' => $name, 'description' => $description,
                    'sort_order' => $i, 'is_active' => true]
            );
        }

        $dishes = [
            // chapter, name, description, price, veg, spicy
            ['biryani', 'Chicken dum biryani', 'A whole leg, saffron rice.', 12.95, false, true],
            ['biryani', 'Mutton dum biryani', 'A whole night in yoghurt and spice.', 15.95, false, true],
            ['biryani', 'Prawn biryani', 'Tiger prawns, fried onions, coriander.', 14.95, false, false],
            ['biryani', 'Chicken 65 biryani', 'Red and crisp, with curry leaves.', 13.50, false, true],
            ['biryani', 'White pepper chicken', 'Mild, creamy and quietly hot.', 12.50, false, false],
            ['biryani', 'Seeraga samba mutton', 'Short southern rice, dark with spice.', 15.50, false, true],
            ['biryani', 'Cashew veg biryani', 'Cashews, peas and beans.', 10.95, true, false],
            ['biryani', 'Garden biryani', 'Carrots, peas, cauliflower and mint.', 10.50, true, false],
            ['with-it', 'Mirchi ka salan', 'Chilli and peanut gravy.', 5.50, true, true],
            ['with-it', 'Onion raita', 'Cold yoghurt, roasted cumin.', 2.50, true, false],
            ['with-it', 'Boiled egg (2 pc)', 'A classic biryani partner.', 2.95, false, false],
            ['sweet-and-cold', 'Gulab jamun', 'Warm, with cardamom syrup.', 4.50, true, false],
            ['sweet-and-cold', 'Rabri firni', 'Slow milk pudding, clay bowl.', 4.95, true, false],
            ['sweet-and-cold', 'Mango lassi', 'Thick, sweet, cold.', 3.95, true, false],
        ];

        $items = [];
        foreach ($dishes as $i => [$chapterSlug, $name, $description, $price, $veg, $spicy]) {
            $item = MenuItem::updateOrCreate(
                ['restaurant_id' => $restaurant->id, 'slug' => Str::slug($name)],
                [
                    'menu_chapter_id' => $chapters[$chapterSlug]->id,
                    'name' => $name,
                    'description' => $description,
                    'price' => $price,
                    'is_veg' => $veg,
                    'is_spicy' => $spicy,
                    'is_available' => true,
                    'sort_order' => $i,
                ]
            );
            $items[$name] = $item;
            $this->seedOptions($restaurant->id, $item);
        }

        // --- Set meals ---
        $this->seedSetMeal($restaurant->id, $items, 'Shahi Solo', 18.95, 23.40,
            'One biryani, one side, one sweet — the full table for one.');
        $this->seedSetMeal($restaurant->id, $items, 'Handi for Two', 34.95, 42.85,
            'Two mains with sides and sweets to share.');
        $this->seedSetMeal($restaurant->id, $items, 'Family Handi', 54.95, 67.80,
            'A family table: mains, sides and sweets together.');

        Offer::updateOrCreate(
            ['restaurant_id' => $restaurant->id, 'code' => 'WELCOME10'],
            ['title' => '10% off your first order', 'description' => 'Use code WELCOME10.',
                'discount_type' => 'percent', 'discount_value' => 10,
                'min_order' => 15.00, 'is_active' => true]
        );

        // --- Demo orders: today + past days, so owner history works at once ---
        if (Order::where('restaurant_id', $restaurant->id)->count() === 0) {
            $this->seedOrder($restaurant, $customerUser, $items, now()->setTime(12, 15),
                'delivery', 'preparing', 'card', 'paid', $deliveryMan, $admin);
            $this->seedOrder($restaurant, $customerUser, $items, now()->setTime(13, 5),
                'pickup', 'new', 'cash', 'cash_on_delivery', null, $admin);
            $this->seedOrder($restaurant, $customerUser, $items, now()->subDay()->setTime(19, 40),
                'delivery', 'delivered', 'card', 'paid', $deliveryMan, $admin);
            $this->seedOrder($restaurant, $customerUser, $items, now()->subDays(2)->setTime(20, 10),
                'delivery', 'delivered', 'cash', 'cash_on_delivery', $deliveryMan, $admin);
        }
    }

    private function seedOptions(int $restaurantId, MenuItem $item): void
    {
        if ($item->optionGroups()->exists()) {
            return;
        }

        $groups = [
            ['Portion', 1, 1, [['Regular', 0], ['Large', 3.00]]],
            ['Spice level', 1, 1, [['Mild', 0], ['Medium', 0], ['Hot', 0]]],
            ['Extras', 0, 4, [
                ['Extra raita', 1.50], ['Extra salan', 2.50],
                ['Boiled egg', 1.50], ['Extra meat', 4.00],
            ]],
        ];

        foreach ($groups as $gi => [$name, $min, $max, $options]) {
            $group = $item->optionGroups()->create([
                'restaurant_id' => $restaurantId,
                'name' => $name,
                'min_select' => $min,
                'max_select' => $max,
                'sort_order' => $gi,
            ]);
            foreach ($options as $oi => [$optionName, $delta]) {
                $group->options()->create([
                    'restaurant_id' => $restaurantId,
                    'name' => $optionName,
                    'price_delta' => $delta,
                    'is_default' => $oi === 0 && $min === 1,
                    'is_available' => true,
                    'sort_order' => $oi,
                ]);
            }
        }
    }

    private function seedSetMeal(int $restaurantId, array $items, string $name,
        float $price, float $compareAt, string $description): void
    {
        $meal = SetMeal::updateOrCreate(
            ['restaurant_id' => $restaurantId, 'name' => $name],
            ['description' => $description, 'price' => $price,
                'compare_at_price' => $compareAt, 'is_active' => true]
        );
        if ($meal->groups()->exists()) {
            return;
        }

        $groups = [
            ['Choose your main', [
                ['Chicken dum biryani', 0], ['Mutton dum biryani', 1.95],
                ['Cashew veg biryani', 0], ['Garden biryani', 0],
            ]],
            ['Choose your side', [
                ['Mirchi ka salan', 0], ['Onion raita', 0],
            ]],
            ['Sweet or drink', [
                ['Gulab jamun', 0], ['Rabri firni', 0.75], ['Mango lassi', 0],
            ]],
        ];

        foreach ($groups as $gi => [$groupName, $choices]) {
            $group = $meal->groups()->create([
                'restaurant_id' => $restaurantId,
                'name' => $groupName,
                'min_select' => 1,
                'max_select' => 1,
                'sort_order' => $gi,
            ]);
            foreach ($choices as $ci => [$choiceName, $delta]) {
                $group->choices()->create([
                    'restaurant_id' => $restaurantId,
                    'menu_item_id' => $items[$choiceName]->id ?? null,
                    'name' => $choiceName,
                    'price_delta' => $delta,
                    'is_available' => true,
                    'sort_order' => $ci,
                ]);
            }
        }
    }

    private function seedOrder(Restaurant $restaurant, User $customer, array $items,
        $placedAt, string $type, string $status, string $method,
        string $paymentStatus, ?DeliveryMan $deliveryMan, User $admin): void
    {
        $picked = [
            [$items['Chicken dum biryani'], 2],
            [$items['Mirchi ka salan'], 1],
            [$items['Gulab jamun'], 2],
        ];
        $subtotal = 0.0;
        foreach ($picked as [$item, $qty]) {
            $subtotal += (float) $item->price * $qty;
        }
        $fee = $type === 'delivery' ? 1.99 : 0.0;

        $order = Order::create([
            'restaurant_id' => $restaurant->id,
            'customer_id' => $customer->id,
            'delivery_man_id' => $deliveryMan?->id,
            'order_number' => 'ORD-'.$placedAt->format('Ymd').'-'.strtoupper(Str::random(6)),
            'type' => $type,
            'status' => $status,
            'payment_method' => $method,
            'payment_status' => $paymentStatus,
            'subtotal' => round($subtotal, 2),
            'discount' => 0,
            'delivery_fee' => $fee,
            'total' => round($subtotal + $fee, 2),
            'customer_name' => $customer->name,
            'customer_phone' => $customer->phone,
            'customer_email' => $customer->email,
            'address' => $type === 'delivery' ? '10 Demo Road, London' : null,
            'postcode' => $type === 'delivery' ? 'E1 2BB' : null,
            'placed_at' => $placedAt,
            'delivered_at' => $status === 'delivered' ? $placedAt->copy()->addMinutes(45) : null,
            'cash_collected_at' => $status === 'delivered' && $method === 'cash'
                ? $placedAt->copy()->addMinutes(45) : null,
        ]);

        foreach ($picked as [$item, $qty]) {
            $order->items()->create([
                'restaurant_id' => $restaurant->id,
                'menu_item_id' => $item->id,
                'name_snapshot' => $item->name,
                'unit_price' => $item->price,
                'quantity' => $qty,
                'line_total' => round((float) $item->price * $qty, 2),
                'options_snapshot' => [],
            ]);
        }

        $order->statusHistory()->create([
            'restaurant_id' => $restaurant->id,
            'changed_by' => $admin->id,
            'from_status' => null,
            'to_status' => $status,
            'note' => 'Seeded demo order',
        ]);

        if ($method === 'card') {
            $order->payments()->create([
                'restaurant_id' => $restaurant->id,
                'provider' => 'demo',
                'method' => 'card',
                'status' => 'paid',
                'amount' => $order->total,
                'currency' => 'GBP',
                'brand' => 'Visa',
                'last4' => '4242',
                'transaction_ref' => 'demo_seed_'.strtolower(Str::random(10)),
                'paid_at' => $placedAt,
            ]);
        }

        if ($deliveryMan && $type === 'delivery') {
            DeliveryAssignment::create([
                'order_id' => $order->id,
                'restaurant_id' => $restaurant->id,
                'delivery_man_id' => $deliveryMan->id,
                'status' => $status === 'delivered' ? 'delivered' : 'assigned',
                'assigned_at' => $placedAt,
                'delivered_at' => $status === 'delivered' ? $placedAt->copy()->addMinutes(45) : null,
            ]);
        }
    }
}
