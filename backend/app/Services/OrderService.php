<?php

namespace App\Services;

use App\Models\DeliveryZone;
use App\Models\MenuItem;
use App\Models\Offer;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\SetMeal;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Creates orders with fully server-side pricing.
 * Client-sent prices/totals are never read.
 */
class OrderService
{
    public function create(Restaurant $restaurant, ?User $customer, array $data): Order
    {
        return DB::transaction(function () use ($restaurant, $customer, $data) {
            $lines = [];
            $subtotal = 0.0;

            foreach ($data['items'] as $index => $line) {
                $quantity = (int) $line['quantity'];

                if (! empty($line['menu_item_id'])) {
                    [$name, $unit, $options, $menuItemId, $setMealId] =
                        $this->priceMenuItem($restaurant, $line, $index);
                } else {
                    [$name, $unit, $options, $menuItemId, $setMealId] =
                        $this->priceSetMeal($restaurant, $line, $index);
                }

                $lineTotal = round($unit * $quantity, 2);
                $subtotal += $lineTotal;
                $lines[] = [
                    'restaurant_id' => $restaurant->id,
                    'menu_item_id' => $menuItemId,
                    'set_meal_id' => $setMealId,
                    'name_snapshot' => $name,
                    'unit_price' => round($unit, 2),
                    'quantity' => $quantity,
                    'line_total' => $lineTotal,
                    'options_snapshot' => $options,
                    'note' => $line['note'] ?? null,
                    '_options' => $options,
                ];
            }

            $subtotal = round($subtotal, 2);
            $settings = $restaurant->settings;
            $minOrder = (float) ($settings->min_order ?? 0);
            if ($minOrder > 0 && $subtotal < $minOrder) {
                throw ValidationException::withMessages([
                    'items' => ["Minimum order is £".number_format($minOrder, 2).'.'],
                ]);
            }

            $discount = $this->offerDiscount($restaurant, $data['offer_code'] ?? null, $subtotal);
            $deliveryFee = $data['type'] === 'delivery'
                ? $this->deliveryFee($restaurant, $data['postcode'] ?? null, $subtotal)
                : 0.0;
            $total = round(max(0, $subtotal - $discount) + $deliveryFee, 2);

            $order = Order::create([
                'restaurant_id' => $restaurant->id,
                'customer_id' => $customer?->id,
                'order_number' => $this->nextOrderNumber(),
                'type' => $data['type'],
                'status' => 'new',
                'payment_method' => $data['payment_method'],
                'payment_status' => $data['payment_method'] === 'cash' ? 'cash_on_delivery' : 'pending',
                'subtotal' => $subtotal,
                'discount' => $discount,
                'delivery_fee' => $deliveryFee,
                'total' => $total,
                'offer_code' => $data['offer_code'] ?? null,
                'customer_name' => $data['customer_name'],
                'customer_phone' => $data['customer_phone'],
                'customer_email' => $data['customer_email'] ?? $customer?->email,
                'address' => $data['type'] === 'delivery' ? ($data['address'] ?? null) : null,
                'postcode' => $data['type'] === 'delivery' ? ($data['postcode'] ?? null) : null,
                'notes' => $data['notes'] ?? null,
                'placed_at' => now(),
            ]);

            foreach ($lines as $line) {
                $options = $line['_options'];
                unset($line['_options']);
                $orderItem = $order->items()->create($line);
                foreach ($options as $option) {
                    $orderItem->options()->create([
                        'restaurant_id' => $restaurant->id,
                        'item_option_id' => $option['item_option_id'] ?? null,
                        'set_meal_choice_id' => $option['set_meal_choice_id'] ?? null,
                        'group_name' => $option['group'],
                        'option_name' => $option['name'],
                        'price_delta' => $option['price_delta'],
                    ]);
                }
            }

            $order->statusHistory()->create([
                'restaurant_id' => $restaurant->id,
                'changed_by' => $customer?->id,
                'from_status' => null,
                'to_status' => 'new',
                'note' => 'Order placed',
            ]);

            return $order->load(['items.options', 'statusHistory', 'restaurant']);
        });
    }

    private function priceMenuItem(Restaurant $restaurant, array $line, int $index): array
    {
        $item = MenuItem::where('restaurant_id', $restaurant->id)
            ->where('is_available', true)
            ->with('optionGroups.options')
            ->find($line['menu_item_id']);

        if (! $item) {
            throw ValidationException::withMessages([
                "items.$index.menu_item_id" => ['Item is not available at this restaurant.'],
            ]);
        }

        $optionIds = collect($line['option_ids'] ?? [])->map(fn ($id) => (int) $id);
        $unit = (float) $item->price;
        $chosen = [];

        foreach ($item->optionGroups as $group) {
            $selected = $group->options
                ->where('is_available', true)
                ->filter(fn ($option) => $optionIds->contains($option->id));

            if ($selected->count() < $group->min_select || $selected->count() > $group->max_select) {
                throw ValidationException::withMessages([
                    "items.$index.option_ids" => [
                        "Choose between {$group->min_select} and {$group->max_select} for {$group->name}.",
                    ],
                ]);
            }

            foreach ($selected as $option) {
                $unit += (float) $option->price_delta;
                $chosen[] = [
                    'group' => $group->name,
                    'name' => $option->name,
                    'price_delta' => round((float) $option->price_delta, 2),
                    'item_option_id' => $option->id,
                ];
            }
            $optionIds = $optionIds->diff($selected->pluck('id'));
        }

        if ($optionIds->isNotEmpty()) {
            throw ValidationException::withMessages([
                "items.$index.option_ids" => ['One or more options do not belong to this item.'],
            ]);
        }

        return [$item->name, $unit, $chosen, $item->id, null];
    }

    private function priceSetMeal(Restaurant $restaurant, array $line, int $index): array
    {
        $setMeal = SetMeal::where('restaurant_id', $restaurant->id)
            ->where('is_active', true)
            ->with('groups.choices')
            ->find($line['set_meal_id']);

        if (! $setMeal) {
            throw ValidationException::withMessages([
                "items.$index.set_meal_id" => ['Set meal is not available at this restaurant.'],
            ]);
        }

        $choiceIds = collect($line['choice_ids'] ?? [])->map(fn ($id) => (int) $id);
        $unit = (float) $setMeal->price;
        $chosen = [];

        foreach ($setMeal->groups as $group) {
            $selected = $group->choices
                ->where('is_available', true)
                ->filter(fn ($choice) => $choiceIds->contains($choice->id));

            if ($selected->count() < $group->min_select || $selected->count() > $group->max_select) {
                throw ValidationException::withMessages([
                    "items.$index.choice_ids" => [
                        "Choose between {$group->min_select} and {$group->max_select} for {$group->name}.",
                    ],
                ]);
            }

            foreach ($selected as $choice) {
                $unit += (float) $choice->price_delta;
                $chosen[] = [
                    'group' => $group->name,
                    'name' => $choice->name,
                    'price_delta' => round((float) $choice->price_delta, 2),
                    'set_meal_choice_id' => $choice->id,
                ];
            }
            $choiceIds = $choiceIds->diff($selected->pluck('id'));
        }

        if ($choiceIds->isNotEmpty()) {
            throw ValidationException::withMessages([
                "items.$index.choice_ids" => ['One or more choices do not belong to this set meal.'],
            ]);
        }

        return [$setMeal->name, $unit, $chosen, null, $setMeal->id];
    }

    private function offerDiscount(Restaurant $restaurant, ?string $code, float $subtotal): float
    {
        if (! $code) {
            return 0.0;
        }

        $offer = Offer::where('restaurant_id', $restaurant->id)
            ->where('code', $code)
            ->first();

        if (! $offer || ! $offer->isCurrentlyActive() || $subtotal < (float) $offer->min_order) {
            throw ValidationException::withMessages([
                'offer_code' => ['This offer code is not valid for this order.'],
            ]);
        }

        $discount = $offer->discount_type === 'percent'
            ? $subtotal * (float) $offer->discount_value / 100
            : (float) $offer->discount_value;

        return round(min($discount, $subtotal), 2);
    }

    private function deliveryFee(Restaurant $restaurant, ?string $postcode, float $subtotal): float
    {
        $prefix = $postcode ? strtoupper(Str::before(trim($postcode), ' ')) : null;

        $zone = DeliveryZone::where('restaurant_id', $restaurant->id)
            ->where('is_active', true)
            ->when($prefix, fn ($q) => $q->where('postcode_prefix', $prefix))
            ->first();

        if ($zone) {
            if ($subtotal < (float) $zone->min_order) {
                throw ValidationException::withMessages([
                    'items' => ["Minimum order for this delivery zone is £".number_format((float) $zone->min_order, 2).'.'],
                ]);
            }

            return round((float) $zone->fee, 2);
        }

        return round((float) ($restaurant->settings->default_delivery_fee ?? 2.99), 2);
    }

    private function nextOrderNumber(): string
    {
        do {
            $number = 'ORD-'.now()->format('Ymd').'-'.strtoupper(Str::random(6));
        } while (Order::where('order_number', $number)->exists());

        return $number;
    }
}
