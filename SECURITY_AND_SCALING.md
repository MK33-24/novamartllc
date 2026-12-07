# Security & Scaling Checklist

## 1. Secrets (kokhono code / GitHub e rakhben na)
| Variable | Kothay rakhben | Notes |
|---|---|---|
| DATABASE_URL, DIRECT_URL | .env + Vercel env | Supabase DB connection |
| SUPABASE_SERVICE_KEY | .env + Vercel env | Server-only. NEXT_PUBLIC_ diye kokhono naa |
| ADMIN_SECRET | .env + Vercel env | Min 32 characters. Na thakle app start hobe na |
| CUSTOMER_SECRET | .env + Vercel env | Min 32 characters. Customer login session er jonno |
| ADMIN_PASSWORD | .env + Vercel env | Strong password (letter + number + symbol) |

Rules:
- `.env` file kokhono GitHub e push korben na (`.gitignore` e ache).
- Secret chat / screenshot / email e share korben na. Share hole Supabase/Vercel theke notun key banaben.
- Local ar production er jonno alada secret rakhben.
- Secret change korle sob user logout hobe (eta normal).

## 2. Authentication (ke kon page dekhte parbe)
- Admin pages (`/admin/*`): sob page e `requireAdmin()`. Cookie signed (HMAC), httpOnly, secure.
- Admin login: 10 bar vul hole 15 minute lock.
- Customer pages (`/account/*`): nijer order chara onno customer er order dekha jay na (customerId check).
- Invoice PDF: admin ba nijer order e kaj korbe.
- Order API: login chara order kora jay na; price server e database theke ashe (browser theke na).
- Customer login: 5 bar vul hole 10 minute lock.

## 3. Security headers (next.config.js)
X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Strict-Transport-Security, Permissions-Policy.

## 4. Speed (database)
- Index added: Order (customerId, status, createdAt, mobile), Product (active+createdAt, category), Notification, Banner, Category.
- Settings ar categories cache hoy (tag based). Admin change korle automatic refresh.

## 5. Scaling roadmap (traffic barle)
| Stage | Users (approx.) | Kaj |
|---|---|---|
| Now | ছোট - মাঝারি | Vercel Hobby/Pro + Supabase Free/Pro |
| Growth | কয়েক হাজার | Supabase Pro (connection pool bara), Vercel Pro |
| Scale | লাখ | Upstash Redis (rate limit + cache), Cloudflare CDN, image optimisation (Supabase Image Transformation), product pagination |
| Large | লক্ষাধিক/মিলিয়ন | Read replica, queue (orders), dedicated DB size, load testing |

Notes:
- Vercel nijei CDN ar load balancing kore (Pro plan e bhalo).
- Homepage e product pagination (ekhon sob product ekshathe load hoy) - product 1000+ hole zoruri.
- Chobi: product image ke webp, 800-1200px e rakhben.
- Rate limit ekhon single server e. Multi-server e Upstash Redis lagbe.

## 6. Redis (Upstash) setup - ekhon add kora ache
1. upstash.com e free account > **Create Database** > Redis.
2. Database er page e **REST API** section e `UPSTASH_REDIS_REST_URL` ar `UPSTASH_REDIS_REST_TOKEN` copy korun.
3. `.env` ar Vercel Environment Variables e add korun.
Na thakle memory te chalbe (single server e thik).

## 7. Product pagination - ekhon ache
- Shop e prothome 24 ta product load hoy, "Load more products" e ar 24 ta kore.
- API: `/api/products?offset=0&limit=24`
- Wishlist: `/api/products?ids=1,2,3`
