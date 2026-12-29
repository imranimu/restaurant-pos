<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ItemOption extends Model
{
    protected $fillable = ['restaurant_id','item_option_group_id','name','price_delta','is_default','is_available','sort_order'];

    protected function casts(): array
    {
        return ['price_delta'=>'decimal:2','is_default'=>'boolean','is_available'=>'boolean','sort_order'=>'integer'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function group()
    {
        return $this->belongsTo(ItemOptionGroup::class, 'item_option_group_id');
    }
}
