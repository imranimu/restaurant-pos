<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLES = ['super_admin', 'owner', 'manager', 'delivery_man', 'customer'];
    public const ADMIN_ROLES = ['super_admin', 'owner', 'manager'];

    protected $fillable = [
        'name', 'email', 'password', 'phone', 'role', 'restaurant_id',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function restaurant()
    {
        return $this->belongsTo(Restaurant::class);
    }

    public function customerProfile()
    {
        return $this->hasOne(Customer::class);
    }

    public function deliveryManProfile()
    {
        return $this->hasOne(DeliveryMan::class);
    }

    public function addresses()
    {
        return $this->hasMany(CustomerAddress::class);
    }

    public function orders()
    {
        return $this->hasMany(Order::class, 'customer_id');
    }

    public function isAdmin(): bool
    {
        return in_array($this->role, self::ADMIN_ROLES, true);
    }

    /** Restaurant ids this user may administer; null = all (super_admin). */
    public function scopedRestaurantIds(): ?array
    {
        if ($this->role === 'super_admin') {
            return null;
        }

        return $this->restaurant_id ? [$this->restaurant_id] : [];
    }
}
