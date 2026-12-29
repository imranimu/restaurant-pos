<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OrderItem extends Model
{
    protected $fillable = ['order_id','restaurant_id','menu_item_id','set_meal_id','name_snapshot','unit_price','quantity','line_total','options_snapshot','note'];

    protected function casts(): array
    {
        return ['unit_price'=>'decimal:2','quantity'=>'integer','line_total'=>'decimal:2','options_snapshot'=>'array'];
    }

    public function order()
    {
        return $this->belongsTo(Order::class);
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function menuItem()
    {
        return $this->belongsTo(MenuItem::class);
    }

    public function setMeal()
    {
        return $this->belongsTo(SetMeal::class);
    }

    public function options()
    {
        return $this->hasMany(OrderItemOption::class);
    }
}
