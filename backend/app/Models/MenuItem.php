<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MenuItem extends Model
{
    protected $fillable = ['restaurant_id','menu_chapter_id','name','slug','description','price','image_url','is_veg','is_spicy','is_available','sort_order'];

    protected function casts(): array
    {
        return ['price'=>'decimal:2','is_veg'=>'boolean','is_spicy'=>'boolean','is_available'=>'boolean','sort_order'=>'integer'];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function chapter()
    {
        return $this->belongsTo(MenuChapter::class, 'menu_chapter_id');
    }

    public function optionGroups()
    {
        return $this->hasMany(ItemOptionGroup::class);
    }
}
