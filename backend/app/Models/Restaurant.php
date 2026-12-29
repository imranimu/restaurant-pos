<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Restaurant extends Model
{
    protected $fillable = ['name','slug','tagline','description','logo_url','cover_url','phone','email','address','postcode','is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function settings()
    {
        return $this->hasOne(RestaurantSetting::class);
    }

    public function openingHours()
    {
        return $this->hasMany(OpeningHour::class);
    }

    public function deliveryZones()
    {
        return $this->hasMany(DeliveryZone::class);
    }

    public function chapters()
    {
        return $this->hasMany(MenuChapter::class);
    }

    public function items()
    {
        return $this->hasMany(MenuItem::class);
    }

    public function setMeals()
    {
        return $this->hasMany(SetMeal::class);
    }

    public function offers()
    {
        return $this->hasMany(Offer::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    public function deliveryMen()
    {
        return $this->hasMany(DeliveryMan::class);
    }
}
