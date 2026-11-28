import { GameGeolocationPosition } from "./gameGeolocationPosition.js"

export class CountryCapital {

    public readonly englishName: string
    public readonly russianName: string
    public readonly position: GameGeolocationPosition

    constructor(
        englishName: string,
        russianName: string,
        latitude: number,
        longitude: number
    ) {
        this.englishName = englishName
        this.russianName = russianName
        this.position = new GameGeolocationPosition(
            latitude,
            longitude
        )
    }
}

export const countryCapitals: CountryCapital[] = [
    new CountryCapital("Abu Dhabi", "Абу-Даби", 24.4539, 54.3773),
    new CountryCapital("Amsterdam", "Амстердам", 52.3676, 4.9041),
    new CountryCapital("Ankara", "Анкара", 39.9334, 32.8597),
    new CountryCapital("Astana", "Астана", 51.1694, 71.4491),
    new CountryCapital("Athens", "Афины", 37.9838, 23.7275),
    new CountryCapital("Baghdad", "Багдад", 33.3152, 44.3661),
    new CountryCapital("Baku", "Баку", 40.4093, 49.8671),
    new CountryCapital("Bangkok", "Бангкок", 13.7563, 100.5018),
    new CountryCapital("Beijing", "Пекин", 39.9042, 116.4074),
    new CountryCapital("Berlin", "Берлин", 52.52, 13.405),
    new CountryCapital("Bogota", "Богота", 4.711, -74.0721),
    new CountryCapital("Brasilia", "Бразилиа", -15.7939, -47.8828),
    new CountryCapital("Brussels", "Брюссель", 50.8503, 4.3517),
    new CountryCapital("Budapest", "Будапешт", 47.4979, 19.0402),
    new CountryCapital("Buenos Aires", "Буэнос-Айрес", -34.6037, -58.3816),
    new CountryCapital("Cairo", "Каир", 30.0444, 31.2357),
    new CountryCapital("Canberra", "Канберра", -35.2809, 149.13),
    new CountryCapital("Copenhagen", "Копенгаген", 55.6761, 12.5683),
    new CountryCapital("Dublin", "Дублин", 53.3498, -6.2603),
    new CountryCapital("Hanoi", "Ханой", 21.0285, 105.8542),
    new CountryCapital("Helsinki", "Хельсинки", 60.1699, 24.9384),
    new CountryCapital("Islamabad", "Исламабад", 33.6844, 73.0479),
    new CountryCapital("Jakarta", "Джакарта", -6.2088, 106.8456),
    new CountryCapital("Kabul", "Кабул", 34.5553, 69.2075),
    new CountryCapital("Kyiv", "Киев", 50.4501, 30.5234),
    new CountryCapital("Lima", "Лима", -12.0464, -77.0428),
    new CountryCapital("Lisbon", "Лиссабон", 38.7223, -9.1393),
    new CountryCapital("London", "Лондон", 51.5074, -0.1278),
    new CountryCapital("Madrid", "Мадрид", 40.4168, -3.7038),
    new CountryCapital("Manila", "Манила", 14.5995, 120.9842),
    new CountryCapital("Mexico City", "Мехико", 19.4326, -99.1332),
    new CountryCapital("Minsk", "Минск", 53.9006, 27.559),
    new CountryCapital("Moscow", "Москва", 55.7558, 37.6173),
    new CountryCapital("Nairobi", "Найроби", -1.2921, 36.8219),
    new CountryCapital("New Delhi", "Нью-Дели", 28.6139, 77.209),
    new CountryCapital("Oslo", "Осло", 59.9139, 10.7522),
    new CountryCapital("Ottawa", "Оттава", 45.4215, -75.6972),
    new CountryCapital("Paris", "Париж", 48.8566, 2.3522),
    new CountryCapital("Prague", "Прага", 50.0755, 14.4378),
    new CountryCapital("Pretoria", "Претория", -25.7479, 28.2293),
    new CountryCapital("Riyadh", "Эр-Рияд", 24.7136, 46.6753),
    new CountryCapital("Rome", "Рим", 41.9028, 12.4964),
    new CountryCapital("Santiago", "Сантьяго", -33.4489, -70.6693),
    new CountryCapital("Seoul", "Сеул", 37.5665, 126.978),
    new CountryCapital("Singapore", "Сингапур", 1.3521, 103.8198),
    new CountryCapital("Stockholm", "Стокгольм", 59.3293, 18.0686),
    new CountryCapital("Tashkent", "Ташкент", 41.2995, 69.2401),
    new CountryCapital("Tbilisi", "Тбилиси", 41.7151, 44.8271),
    new CountryCapital("Tehran", "Тегеран", 35.6892, 51.389),
    new CountryCapital("Tokyo", "Токио", 35.6895, 139.6917),
    new CountryCapital("Vienna", "Вена", 48.2082, 16.3738),
    new CountryCapital("Warsaw", "Варшава", 52.2297, 21.0122),
    new CountryCapital("Washington", "Вашингтон", 38.9072, -77.0369),
    new CountryCapital("Wellington", "Веллингтон", -41.2866, 174.7756),
    new CountryCapital("Yerevan", "Ереван", 40.1792, 44.4991)
]
