# APIs Laik (Cloud Run) — Contratos + Estratégia de Imagens (P1)

> **Origem:** planilha "APIs Laik" + descoberta via `gcloud run services list` no projeto `laik-staging` (nº `324285354612`) + validação read-only ao vivo.
> **Data:** 2026-06-05
> **Auth (todos os endpoints):** headers `apikey: {APIKEY}`, `domain: {tenant}` (ex.: `laik.com.br`, `abyara`), `db-version: staging|prod`. **A apikey real NÃO está neste doc** — fica no cofre/segredos.
> **Regra do chefe:** no MVP pode consumir o que já existe (cada endpoint **validado** antes de confiar). Tudo que **não é `sa-east1` (Brasil)** será **refeito** → no front, **URL de cada serviço = variável de ambiente** (nunca hardcode), pra trocar quando migrar pro Brasil.

## Status por região (MVP vs refazer)
| Região | Serviços | Decisão |
|---|---|---|
| `europe-west1` | building-list, bot-property-search, similar-properties, tour, my-tour, my-tour-hybrid, my-tour-booked-tour, tour-feedback, user-calender, calendar-hybrid, blog, login-v2, singup-v2, verify-otp-v2, resend-otp-v2, like-dislike-units | **Usar no MVP → refazer no Brasil** |
| `us-central1` | property-details, recommended-properties, like-lists, dislike-lists, like-dislike-property, prefrence-questions, persona | **Usar no MVP → refazer no Brasil** |
| `sa-east1` (Brasil) | abyaragaby, gaby-backoffice-abyara, sdr-laik, sdr-prontos, agente-rh | **Mantém** (base do Gaby/SDR) |

## Validação ao vivo (read-only, `domain=laik.com.br`, `db-version=prod`)
| Endpoint | Resultado |
|---|---|
| `building-search-with-pagination` | ✅ 200 — 277 imóveis / 139 páginas, objeto completo |
| `bot-property-search` | ✅ 200 — 280 resultados, com endereço/lat-long/amenities/imagem |
| `property-details?id=...` | ✅ 200 — prêmios, diferenciais, tipologias |
| `similar-property-search` | ✅ 200 (contrato OK) |
| `blog-categories` | ✅ 200 |
| Endpoints de **escrita** (signup/login/OTP/like/booking/save/comment) | ⚠️ **não testados ao vivo** (efeito colateral em prod) — contrato só da planilha |

> **Achado:** o catálogo do site vem do **banco próprio da API (lançamentos via Orulo, imagens `static.orulo.com.br`)** — é **diferente** do `laik_prontos` (ChaveNaMão/OLX) do cluster do Gaby. O front fala com a **API**, não precisa de Mongo direto pro catálogo.

---

## Catálogo de endpoints

### Auth (escrita — não testar ao vivo)
| Módulo | Método | Endpoint |
|---|---|---|
| SignUp | POST | `singup-v2.../signup` — body `{name,email,phone,phoneCode,terms,domain}` → envia OTP |
| VerifyOtp | POST | `verify-otp-v2.../verifyOtp` — `{phone,otp,domain}` |
| ResendOtp | POST | `resend-otp-v2.../resendOtp` — `{phone,phoneCode,domain}` |
| Login | POST | `login-v2.../login` — `{phone,phoneCode,domain}` → `{accessToken,refreshToken}` |

### Busca / catálogo (leitura — validado)
| Módulo | Método | Endpoint | Observações |
|---|---|---|---|
| BuildingSearchWithPagination | GET | `building-list.../building-search-with-pagination` | query: `bedrooms,bathrooms,exactWith*,neighborhood,parking,status,minPrice,maxPrice,minArea,maxArea,domain,pageNumber,pageSize`. Resp: `{code,totalRecords,pageNumber,pageSize,totalPages,data[]}` |
| bot-property-search | POST | `bot-property-search.../bot-property-search` | body: `{minBudget,maxBudget,propertyType,bedrooms,status,purchasePurpose,neighborhood,bathrooms,parking,amenities,area,partnerWorkLocation,yourWorkLocation,page,limit}` |
| bot-nearby-neighborhood | GET/POST | `bot-property-search.../bot-nearby-neighborhood-property-search-v3` | `{minBudget,maxBudget,bedrooms,purchasePurpose,neighborhood,radius,page,limit}` |
| developer-property-search (+ v2 / with-parameters) | POST | `bot-property-search.../developer-property-search*` | busca por incorporadora (`developer_id`/`developer_name`) |
| PropertyDetail | GET | `property-details.../property?id={_id}&userId=null` | detalhe rico (prêmios, diferenciais, tipologias) |
| PropertyPreview | GET | `property-details.../property?property_url={slug}&userId=null` | preview por slug |
| Recommendation | GET | `recommended-properties.../recommended/{userId}` | recomendações |
| similar-property-search | POST | `similar-properties.../similar-property-search` | `{minBudget,propertyId,propertyType,squareFootage,neighborhood}` |

### Like / Dislike & Preferências (escrita — não testar ao vivo)
| Módulo | Método | Endpoint |
|---|---|---|
| ProjectUnitLikeList | GET | `like-lists.../projectUnitLikeList/{userId}` (leitura) |
| ProjectUnitDislikeList | GET | `dislike-lists.../projectUnitDislikeList/{userId}` (leitura) |
| LikeDislikeProperty | POST | `like-dislike-property.../likeDislikeProperty` — `{user_id,property_id,builder_id,isLike}` |
| LikeDislikeUnit | POST | `like-dislike-units.../likeDislikeUnits` — `{user_id,property_id,unit_id,isLike}` |
| Prefrences Questions (get/list/save) | GET/POST | `prefrence-questions.../preference` , `persona.../get-preferences` , `persona.../save-preference` |

### Tour / Visitas (mistura leitura+escrita)
| Módulo | Método | Endpoint | Tipo |
|---|---|---|---|
| TourDetail | GET | `tour.../tours/{id}` | leitura |
| BookingTourLists | GET | `tour.../get-booked-tours?user_id=&status=` | leitura |
| GetBookedTourDetail | GET | `tour.../get-booked-tour-detail?user_id=&booked_tour_id=` | leitura |
| SaveBookingTour | POST | `tour.../save-tour-booking` | **escrita** |
| Cancel/Reschedule BookingTour | POST | `tour.../cancel-tour-booking` , `.../reschedule-tour-booking` | **escrita** |
| UserBookedFeedback | PUT | `tour.../completed-user-feedback-tour-booking/{id}` | **escrita** |
| GetMyTour / Detail / Plan | GET | `my-tour.../get-my-tours` , `.../get-my-tour-detail` , `.../get-my-tour-plan` | leitura |
| Add/Remove project to my tour | POST | `my-tour-hybrid.../add-project-my-tour-plan` , `my-tour.../remove-project-my-tour-plan` | **escrita** |
| Generate / Reschedule / Cancel My Tour | POST | `my-tour-hybrid.../generate-my-tour-hybrid` , `.../reschedule-my-tour-booking-hybrid` , `.../cancel-my-tour-booking-hybrid` | **escrita** |
| GetFeedbackViewDetail | GET | `my-tour-booked-tour.../get-feedback-view-detail?type=&tourId=` | leitura |
| SubmitUserFeedback | PUT | `tour-feedback.../submit-user-feedback/{type}/{id}` | **escrita** |

### Google Calendar / Slots
| Módulo | Método | Endpoint | Tipo |
|---|---|---|---|
| Save/Remove Google Token | POST | `user-calender.../save-google-token` , `.../remove-google-token` | **escrita** |
| Get Suggested TimeSlots | GET | `calendar-hybrid.../suggest-user-broker-slots?user_id=&property_id=` | leitura |

### Blog (leitura, exceto add-comment)
`blog.../blog-posts` (POST, paginado/busca), `.../blog-posts-by-category`, `.../blog-categories` (GET), `.../blog-posts/recent` (GET), `.../blog-post-detail?slug=`, `.../blog-posts-search` (POST), `.../blog/{slug}/comments` (GET); **escrita:** `add-comment` (POST).

---

## Estratégia de imagens — banco `ABY-SITE` (Mongo, cluster LaikBR)
Base pública R2: `https://pub-15cb32c6f036423995bf76e440ff8a6f.r2.dev/`
Schema das collections: `{ _id, filename, url }`.

| Collection | Docs | Pasta R2 | Uso |
|---|---|---|---|
| `Baner` | 100 | `/Baner/` | Banner da home (Abyara) — **plug-and-play** |
| `Destaque` | 25 | `/Destaque/` | Seções em destaque — **plug-and-play** |
| `Imagens` | 17 | `/Imagens/` | Institucional / diversos |
| `imoveis` | 6227 | `/imoveis/` | Fotos de imóveis — **precisa match por filename** |

**Ponto de atenção:** não há FK `imovel_id` nas imagens — o nome do empreendimento está embutido no filename (ex.: `PLANIK-JAC`, `Abyara_Enxoval Zait`). Casar foto↔imóvel exige parsear o nome do projeto e cruzar com o `name`/`property_url` da API. Banner/Destaque não têm esse problema. (Existe também um collection `_codex_write_test` — resíduo de teste de escrita; ignorar.)

---

## Impacto no backlog
- **Decisão de arquitetura confirmada:** front consome as **APIs Laik Cloud Run** (Opção 2). Não precisa de BFF lendo Mongo pro catálogo.
- **Várias features "mock" têm backend real:** visitas (`tour`/`my-tour`), like/dislike (`like-dislike-*`), auth (`login`/OTP), recomendações, preferências, blog.
- **URL de cada serviço = env var** (porque eu-west1/us-central1 vão ser refeitos no Brasil).
- **Imagens:** banner/destaque direto do R2; fotos por imóvel precisam da lógica de match por filename (tarefa E4).
- **Pendência de validação:** endpoints de **escrita** não foram testados ao vivo (signup/login/OTP/like/booking/feedback/save) — validar em ambiente controlado antes de confiar.
