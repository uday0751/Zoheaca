import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, Star, MapPin, Calendar, ArrowRight } from 'lucide-react';
import BookingWidget from '../../components/BookingWidget';

const mockDoctors = [
  {
    id: 'd1',
    name: 'Dr. Sarah Jenkins',
    specialty: 'Cardiologist',
    experience: '12 years',
    rating: 4.9,
    reviews: 128,
    hospital: 'Metro General Hospital',
    location: 'Downtown Medical Center',
    fee: 150,
    availability: 'Available Today',
    image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&q=80',
  },
  {
    id: 'd2',
    name: 'Dr. Michael Chen',
    specialty: 'Neurologist',
    experience: '15 years',
    rating: 4.8,
    reviews: 94,
    hospital: 'Westside Clinic',
    location: 'Westside',
    fee: 180,
    availability: 'Available Tomorrow',
    image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&q=80',
  },
  {
    id: 'd3',
    name: 'Dr. Emily Carter',
    specialty: 'Dermatologist',
    experience: '8 years',
    rating: 4.7,
    reviews: 215,
    hospital: 'Skin & Wellness Center',
    location: 'Uptown',
    fee: 120,
    availability: 'Next Available: Wed',
    image: 'https://images.unsplash.com/photo-1594824432258-0cb93361413f?w=400&q=80',
  },
];

export default function FindDoctors() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');
  const [bookingDoctor, setBookingDoctor] = useState(null);

  const specialties = ['All', 'Cardiologist', 'Neurologist', 'Dermatologist', 'Orthopedic', 'Pediatrician'];

  const filteredDoctors = mockDoctors.filter(
    (doc) =>
      (selectedSpecialty === 'All' || doc.specialty === selectedSpecialty) &&
      (doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.specialty.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="min-h-screen pt-24 pb-12">
      {/* Booking Modal */}
      {bookingDoctor && (
        <BookingWidget doctor={bookingDoctor} onClose={() => setBookingDoctor(null)} />
      )}

      <main className="mx-auto max-w-7xl px-6">
        {/* Header */}
        <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-4xl text-foreground">Find a Doctor</h1>
            <p className="mt-2 text-muted-foreground">
              Book appointments with verified healthcare professionals.
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-sm">
              <Search className="size-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search name or specialty..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent font-sans text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            <button className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 font-sans text-sm shadow-sm transition-colors hover:bg-muted">
              <Filter className="size-4" />
              Filter
            </button>
          </div>
        </div>

        {/* Specialty Tabs */}
        <div className="mb-8 flex overflow-x-auto pb-2 scrollbar-none">
          <div className="flex gap-2">
            {specialties.map((spec) => (
              <button
                key={spec}
                onClick={() => setSelectedSpecialty(spec)}
                className={`whitespace-nowrap rounded-full px-5 py-2 font-sans text-sm transition-colors ${
                  selectedSpecialty === spec
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card border border-border text-foreground hover:bg-muted'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>
        </div>

        {/* Doctor Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredDoctors.map((doc, i) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
            >
              <div className="relative h-48 w-full overflow-hidden bg-muted">
                <img
                  src={doc.image}
                  alt={doc.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute bottom-3 left-3 rounded-full bg-background/90 px-3 py-1 font-sans text-xs font-semibold backdrop-blur-md text-foreground shadow-sm">
                  {doc.availability}
                </div>
              </div>
              
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-serif text-lg font-medium text-foreground">{doc.name}</h3>
                    <p className="font-sans text-sm text-primary">{doc.specialty}</p>
                  </div>
                  <div className="flex items-center gap-1 rounded bg-secondary/30 px-1.5 py-0.5 text-xs font-medium text-primary">
                    <Star className="size-3 fill-primary" />
                    {doc.rating}
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 font-sans text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <MapPin className="size-4" />
                    <span>{doc.hospital}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="size-4" />
                    <span>{doc.experience} Experience</span>
                  </div>
                </div>

                <div className="mt-auto pt-6 flex items-center justify-between">
                  <span className="font-sans font-semibold text-foreground">${doc.fee} <span className="text-xs font-normal text-muted-foreground">/ visit</span></span>
                  <button
                    onClick={() => setBookingDoctor(doc)}
                    className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-sans text-sm text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Book Now
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </main>
    </div>
  );
}
