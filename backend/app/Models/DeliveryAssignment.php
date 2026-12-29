<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class DeliveryAssignment extends Model
{
    protected $fillable = ['order_id','restaurant_id','delivery_man_id','status','assigned_at','picked_up_at','delivered_at'];

    protected function casts(): array
    {
        return ['assigned_at'=>'datetime','picked_up_at'=>'datetime','delivered_at'=>'datetime'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function deliveryMan()
    {
        return $this->belongsTo(DeliveryMan::class);
    }
}
