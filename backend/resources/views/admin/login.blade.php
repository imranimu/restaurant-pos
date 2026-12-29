<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Admin Login — Restaurant POS</title>
    <link rel="stylesheet" href="{{ asset('css/admin.css') }}">
</head>
<body>
<div class="login">
    <h1>Admin Login</h1>
    <p class="sub">Restaurant ordering platform</p>
    @if ($errors->any())
        <div class="errors">
            @foreach ($errors->all() as $error)
                <div>{{ $error }}</div>
            @endforeach
        </div>
    @endif
    <form method="POST" action="{{ route('admin.login') }}">
        @csrf
        <label for="email">Email</label>
        <input id="email" name="email" type="email" value="{{ old('email') }}" required autofocus>
        <label for="password">Password</label>
        <input id="password" name="password" type="password" required>
        <label class="check"><input type="checkbox" name="remember" value="1"> Remember me</label>
        <button class="btn gold" type="submit" style="width:100%">Sign in</button>
    </form>
    <p class="muted mt">Demo: admin@shahihandi.test / password</p>
</div>
</body>
</html>
