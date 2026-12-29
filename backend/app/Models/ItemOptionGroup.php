<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ItemOptionGroup extends Model
{
    protected $fillable = ['restaurant_id','menu_item_id','name','min_select','max_select','sort_order'];

    protected function casts(): array
    {
        return ['min_select'=>'integer','max_select'=>'integer','sort_order'=>'integer'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function item()
    {
        return $this->belongsTo(MenuItem::class, 'menu_item_id');
    }

    public function options()
    {
        return $this->hasMany(ItemOption::class);
    }
}
