<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'Admin') — Restaurant POS</title>
    <link rel="stylesheet" href="{{ asset('css/admin.css') }}">
</head>
<body>
<header class="topbar">
    <span class="brand">Shahi Handi · Admin</span>
    <nav class="nav">
        <a href="{{ route('admin.dashboard') }}">Dashboard</a>
        <a href="{{ route('admin.orders.index') }}">Orders</a>
        <a href="{{ route('admin.chapters.index') }}">Chapters</a>
        <a href="{{ route('admin.items.index') }}">Menu Items</a>
        <a href="{{ route('admin.set-meals.index') }}">Set Meals</a>
        <a href="{{ route('admin.restaurants.index') }}">Restaurants</a>
        <a href="{{ route('admin.delivery-men.index') }}">Delivery Men</a>
    </nav>
    <span class="spacer"></span>
    <span>{{ auth()->user()->name }} ({{ auth()->user()->role }})</span>
    <form method="POST" action="{{ route('admin.logout') }}">
        @csrf
        <button class="btn gold" type="submit">Logout</button>
    </form>
</header>
<main class="wrap">
    @if (session('success'))
        <div class="flash">{{ session('success') }}</div>
    @endif
    @if ($errors->any())
        <div class="errors">
            @foreach ($errors->all() as $error)
                <div>{{ $error }}</div>
            @endforeach
        </div>
    @endif
    @yield('content')
</main>
</body>
</html>
