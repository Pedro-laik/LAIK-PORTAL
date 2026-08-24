export interface IProject {
  id: string
  name: string
  subtitle: string
  logoImage: string
  location: string
  bedroomsRange: string
  areaRange: string
  bathroomsRange: string
  parkingRange: string
  startingPrice: string
  badges: string[]
  unitIds: string[]
  latitude?: number
  longitude?: number
}
