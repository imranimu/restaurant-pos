<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SetMealChoice extends Model
{
    protected $fillable = ['restaurant_id','set_meal_group_id','menu_item_id','name','price_delta','is_available','sort_order'];

    protected function casts(): array
    {
        return ['price_delta'=>'decimal:2','is_available'=>'boolean','sort_order'=>'integer'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function group()
    {
        return $this->belongsTo(SetMealGroup::class, 'set_meal_group_id');
    }

    public function menuItem()
    {
        return $this->belongsTo(MenuItem::class);
    }
}
