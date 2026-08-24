/**
 * Central JSDoc type definitions for the domain model. The project is plain
 * JavaScript (matching the existing frontend), so these typedefs exist to
 * give editors/IDEs autocomplete and inline type-checking (via `// @ts-check`
 * or your editor's JS language service) without introducing a TypeScript
 * build step. Import nothing at runtime from this file — it's types only.
 *
 * @typedef {"user"|"admin"} Role
 *
 * @typedef {Object} UserEntity
 * @property {string} _id
 * @property {string} name
 * @property {string} email
 * @property {Role} role
 * @property {string} [phone]
 * @property {string|null} [avatar]
 * @property {boolean} isActive
 * @property {boolean} hasOrdered
 * @property {Address[]} addresses
 *
 * @typedef {Object} Address
 * @property {string} _id
 * @property {string} label
 * @property {string} line1
 * @property {string} [line2]
 * @property {string} city
 * @property {string} [postalCode]
 * @property {string} [phone]
 * @property {boolean} isDefault
 *
 * @typedef {Object} ProductEntity
 * @property {string} _id
 * @property {string} name
 * @property {string} slug
 * @property {string} description
 * @property {number} price
 * @property {number} [originalPrice] present only when an active discount applies
 * @property {string} category
 * @property {string[]} images
 * @property {number} stock
 * @property {boolean} isAvailable
 * @property {string[]} tags
 *
 * @typedef {"pending"|"paid"|"preparing"|"out_for_delivery"|"delivered"|"cancelled"} OrderStatus
 * @typedef {"pending"|"paid"|"failed"|"refunded"} PaymentStatus
 * @typedef {"cod"|"stripe"} PaymentProviderName
 *
 * @typedef {Object} OrderItemEntity
 * @property {string|null} product
 * @property {string} name
 * @property {string|null} image
 * @property {number} unitPrice
 * @property {number} quantity
 * @property {Array<{layer:number,item:string,price:number}>} [layers]
 * @property {number} lineTotal
 *
 * @typedef {Object} OrderEntity
 * @property {string} _id
 * @property {string} orderNumber
 * @property {string} user
 * @property {OrderItemEntity[]} items
 * @property {number} subtotal
 * @property {number} discountAmount
 * @property {number} deliveryFee
 * @property {number} taxAmount
 * @property {number} total
 * @property {OrderStatus} status
 * @property {PaymentStatus} paymentStatus
 * @property {PaymentProviderName} paymentProvider
 *
 * @typedef {"order"|"demo"} ClubAccessSource
 * @typedef {"pending"|"accepted"|"rejected"} ClubRequestStatus
 *
 * @typedef {Object} ClubAccessEntity
 * @property {string} _id
 * @property {string} user
 * @property {string} token
 * @property {ClubAccessSource} source
 * @property {string} [order]
 * @property {string} expiresAt ISO date string — this Club access token is
 *   deleted automatically at/after this moment (MongoDB TTL index; see
 *   models/Club.js). Access is always temporary, never permanent.
 *
 * @typedef {Object} ChatRoomEntity
 * @property {string} _id
 * @property {string} [club] no longer set for Club-flow rooms — kept only
 *   for backward-compatible admin display
 * @property {string[]} members
 * @property {boolean} isActive
 * @property {string} expiresAt ISO date string — room + its messages are
 *   deleted automatically at/after this moment (MongoDB TTL index; see
 *   models/ChatRoom.js and models/ChatMessage.js)
 *
 * @typedef {Object} ApiSuccessEnvelope
 * @property {true} success
 * @property {string} message
 * @property {*} data
 * @property {{page:number,limit:number,total:number,totalPages:number,hasNextPage:boolean,hasPrevPage:boolean}} [meta]
 *
 * @typedef {Object} ApiErrorEnvelope
 * @property {false} success
 * @property {string} message
 * @property {string} code
 * @property {Array<{path:string,message:string}>} [errors]
 */

export {};
