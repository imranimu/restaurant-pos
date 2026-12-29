<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    protected $fillable = ['order_id','restaurant_id','provider','method','status','amount','currency','brand','last4','transaction_ref','paid_at','meta'];

    protected function casts(): array
    {
        return ['amount'=>'decimal:2','paid_at'=>'datetime','meta'=>'array'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }
}
