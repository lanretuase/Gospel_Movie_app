# API Documentation

## Overview

Gospel Movies API provides programmatic access to the platform's features including movies, users, reviews, ratings, and social interactions.

## Base URL

```
Development: http://localhost:5000
Production: https://api.gospelmovies.com
```

## Authentication

Most endpoints require user authentication. Use session-based authentication with cookies.

### Login

```http
POST /login
Content-Type: application/x-www-form-urlencoded

email=user@example.com&password=secretpassword
```

**Response:**
```json
{
  "success": true,
  "redirect": "/",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "username": "johndoe"
  }
}
```

## Endpoints

### Movies

#### Get All Movies

```http
GET /movies
```

**Query Parameters:**
- `genre` (optional): Filter by genre
- `search` (optional): Search query
- `page` (optional): Page number (default: 1)

**Response:** HTML page with movies

#### Get Movie Details

```http
GET /movie/<movie_id>
```

**Response:** HTML page with movie details

#### Watch Movie

```http
GET /watch/<movie_id>
```

**Authentication Required**

**Response:** HTML video player page

### Ratings & Reviews

#### Rate Movie

```http
POST /api/rate_movie
Content-Type: application/json

{
  "movie_id": 1,
  "rating": 5
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Rating submitted successfully",
  "new_average": 4.5,
  "rating_count": 120
}
```

#### Submit Review

```http
POST /api/submit_review
Content-Type: application/json

{
  "movie_id": 1,
  "title": "Amazing Movie!",
  "content": "This movie changed my life...",
  "rating": 5,
  "contains_spoilers": false
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Review submitted successfully",
  "review_id": 42
}
```

#### Get Movie Reviews

```http
GET /api/movie_reviews/<movie_id>?page=1&sort=newest
```

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `sort` (optional): Sort order - `newest`, `oldest`, `helpful` (default: newest)

**Response:**
```json
{
  "reviews": [
    {
      "id": 42,
      "user": {
        "username": "johndoe",
        "id": 1
      },
      "title": "Amazing Movie!",
      "content": "This movie changed my life...",
      "rating": 5,
      "contains_spoilers": false,
      "helpful_count": 15,
      "not_helpful_count": 2,
      "created_at": "2024-11-10T12:00:00"
    }
  ],
  "pagination": {
    "page": 1,
    "pages": 5,
    "total": 48,
    "has_next": true,
    "has_prev": false
  }
}
```

#### Mark Review as Helpful

```http
POST /api/review_helpful
Content-Type: application/json

{
  "review_id": 42,
  "helpful": true
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "helpful_count": 16,
  "not_helpful_count": 2
}
```

### Social Features

#### Follow User

```http
POST /api/follow
Content-Type: application/json

{
  "user_id": 5
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Successfully followed user",
  "is_following": true
}
```

#### Unfollow User

```http
POST /api/unfollow
Content-Type: application/json

{
  "user_id": 5
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Successfully unfollowed user",
  "is_following": false
}
```

#### Like Activity

```http
POST /api/like_activity
Content-Type: application/json

{
  "activity_id": 123
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "likes": 42
}
```

### Watchlist

#### Add to Watchlist

```http
POST /api/add_to_watchlist
Content-Type: application/json

{
  "movie_id": 1
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Added to watchlist"
}
```

#### Remove from Watchlist

```http
POST /api/remove_from_watchlist
Content-Type: application/json

{
  "movie_id": 1
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Removed from watchlist"
}
```

### User Profile

#### Get User Profile

```http
GET /profile/<username>
```

**Response:** HTML profile page

#### Update Profile

```http
POST /api/update_profile
Content-Type: application/json

{
  "bio": "Movie enthusiast and gospel lover",
  "favorite_genre": "Drama",
  "location": "Lagos, Nigeria"
}
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Profile updated successfully"
}
```

### Analytics

#### Get Platform Overview

```http
GET /api/analytics/overview
```

**Authentication Required** (Admin only)

**Response:**
```json
{
  "total_users": 10000,
  "total_movies": 500,
  "total_views": 150000,
  "active_users": 2500,
  "monthly_growth": 15.5
}
```

#### Get Content Analytics

```http
GET /api/analytics/content
```

**Authentication Required** (Admin only)

**Response:**
```json
{
  "top_movies": [
    {
      "id": 1,
      "title": "The Gospel Truth",
      "views": 5000,
      "rating": 4.8
    }
  ],
  "genre_performance": {
    "Drama": 35000,
    "Documentary": 28000
  }
}
```

### Subscriptions

#### Create Checkout Session

```http
POST /api/create_checkout_session
Content-Type: application/json

{
  "plan": "premium"
}
```

**Authentication Required**

**Response:**
```json
{
  "checkout_url": "https://checkout.stripe.com/session_abc123"
}
```

#### Cancel Subscription

```http
POST /api/cancel_subscription
```

**Authentication Required**

**Response:**
```json
{
  "success": true,
  "message": "Subscription cancelled successfully"
}
```

### Search

#### Search Movies

```http
GET /search?q=gospel&genre=Drama&year=2024
```

**Query Parameters:**
- `q`: Search query
- `genre` (optional): Filter by genre
- `year` (optional): Filter by year
- `rating_min` (optional): Minimum rating

**Response:** HTML search results page

## Error Responses

### Common Error Codes

- `400 Bad Request`: Invalid request parameters
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `500 Internal Server Error`: Server error

**Error Response Format:**
```json
{
  "success": false,
  "error": "Error message description"
}
```

## Rate Limiting

- Anonymous users: 100 requests per hour
- Authenticated users: 1000 requests per hour
- Admin users: Unlimited

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1699632000
```

## Webhooks

### Stripe Webhooks

```http
POST /webhook/stripe
```

Handles subscription events from Stripe.

**Supported Events:**
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`

## SDK Examples

### Python

```python
import requests

# Login
session = requests.Session()
response = session.post('http://localhost:5000/login', data={
    'email': 'user@example.com',
    'password': 'password'
})

# Rate a movie
response = session.post('http://localhost:5000/api/rate_movie', json={
    'movie_id': 1,
    'rating': 5
})
print(response.json())
```

### JavaScript

```javascript
// Rate a movie
fetch('/api/rate_movie', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrfToken
    },
    body: JSON.stringify({
        movie_id: 1,
        rating: 5
    })
})
.then(response => response.json())
.then(data => console.log(data));
```

### cURL

```bash
# Login
curl -X POST http://localhost:5000/login \
  -d "email=user@example.com&password=password" \
  -c cookies.txt

# Rate a movie
curl -X POST http://localhost:5000/api/rate_movie \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"movie_id": 1, "rating": 5}'
```

## Best Practices

1. **Always handle errors**: Check response status codes
2. **Use HTTPS**: In production, always use HTTPS
3. **Respect rate limits**: Implement exponential backoff
4. **Cache responses**: Cache data when appropriate
5. **Validate input**: Always validate user input
6. **Use CSRF tokens**: Include CSRF tokens in POST requests

## Support

For API support:
- Email: api@gospelmovies.com
- Documentation: https://docs.gospelmovies.com
- GitHub: https://github.com/lanretuase/Gospel_Movie_app

---

**Last Updated:** November 10, 2024
**Version:** 1.0.0
