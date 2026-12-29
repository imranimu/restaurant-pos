<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = ['restaurant_id','customer_id','delivery_man_id','order_number','type','status','payment_method','payment_status','subtotal','discount','delivery_fee','total','offer_code','customer_name','customer_phone','customer_email','address','postcode','notes','placed_at','delivered_at','cash_collected_at'];

    protected function casts(): array
    {
        return ['subtotal'=>'decimal:2','discount'=>'decimal:2','delivery_fee'=>'decimal:2','total'=>'decimal:2','placed_at'=>'datetime','delivered_at'=>'datetime','cash_collected_at'=>'datetime'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function customer()
    {
        return $this->belongsTo(User::class, 'customer_id');
    }

    public function deliveryMan()
    {
        return $this->belongsTo(DeliveryMan::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }

    public function statusHistory()
    {
        return $this->hasMany(OrderStatusHistory::class);
    }

    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    public function assignments()
    {
        return $this->hasMany(DeliveryAssignment::class);
    }

    /** Cash the rider still has to collect at the door (0 when card/paid). */
    public function cashToCollect(): float
    {
        return $this->payment_method === 'cash' && ! $this->cash_collected_at
            ? (float) $this->total
            : 0.0;
    }

    public const STATUSES = ['new','accepted','preparing','sealed','on_its_way','delivered','cancelled'];

    public function recordStatus(string $to, ?int $changedBy = null, ?string $note = null): void
    {
        $from = $this->status;
        $this->status = $to;
        if ($to === 'delivered' && ! $this->delivered_at) {
            $this->delivered_at = now();
        }
        $this->save();
        $this->statusHistory()->create([
            'restaurant_id' => $this->restaurant_id,
            'changed_by' => $changedBy,
            'from_status' => $from,
            'to_status' => $to,
            'note' => $note,
        ]);
    }
}
