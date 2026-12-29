@extends('admin.layout')
@section('title', 'Set Meals')
@section('content')
    <h1>Set Meals</h1>
    <p class="sub">Builder set meals with main, side and sweet/drink choices.</p>
    <table>
        <thead><tr><th>Name</th><th>Restaurant</th><th class="right">Price</th><th class="right">Compare at</th><th class="right">Saving</th><th>Choices</th><th>Active</th></tr></thead>
        <tbody>
        @forelse ($setMeals as $meal)
            <tr>
                <td>{{ $meal->name }}<div class="muted">{{ $meal->description }}</div></td>
                <td>{{ $meal->restaurant->name }}</td>
                <td class="right">£{{ number_format((float) $meal->price, 2) }}</td>
                <td class="right">{{ $meal->compare_at_price ? '£'.number_format((float) $meal->compare_at_price, 2) : '—' }}</td>
                <td class="right">{{ $meal->saving !== null ? '£'.number_format($meal->saving, 2) : '—' }}</td>
                <td>
                    @foreach ($meal->groups as $group)
                        <div><strong>{{ $group->name }}:</strong>
                            {{ $group->choices->pluck('name')->implode(', ') }}</div>
                    @endforeach
                </td>
                <td>{{ $meal->is_active ? 'Yes' : 'No' }}</td>
            </tr>
        @empty
            <tr><td colspan="7" class="muted">No set meals yet.</td></tr>
        @endforelse
        </tbody>
    </table>
    <div class="mt">{{ $setMeals->links() }}</div>
@endsection
