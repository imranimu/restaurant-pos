<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RestaurantSetting extends Model
{
    protected $fillable = ['restaurant_id','currency','timezone','min_order','default_delivery_fee','is_open','accepts_delivery','accepts_pickup','theme_primary','theme_accent','extra'];

    protected function casts(): array
    {
        return ['min_order'=>'decimal:2','default_delivery_fee'=>'decimal:2','is_open'=>'boolean','accepts_delivery'=>'boolean','accepts_pickup'=>'boolean','extra'=>'array'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }
}
