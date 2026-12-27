// LOCATION: public/service/service-map.js - V2 - 153 SERVICE MAP - FULL CODE

window.SERVICE_CATEGORIES = [
  { id:'ghar', name:'Ghar Ki Service', icon:'🏠', color:'#f97316', booking:'Karigar Bulao',
    fields:['problem','address','time'], tabs:['booking','kaam','bill','finance'],
    list:['Plumber','Electrician','Carpenter Badhai','Painter','Raj Mistri','Welder','AC Repair','Fridge Repair','Washing Machine Repair','TV Repair','RO Water Purifier','Chimney Repair','Geyser Repair','Pest Control','House Cleaning'] },
  { id:'gaadi', name:'Gaadi Wali Service', icon:'🚗', color:'#64748b', booking:'Service Book Karo',
    fields:['vehicleNo','problem','time'], tabs:['booking','job-card','bill','finance'],
    list:['Car Mechanic','Bike Mechanic','Tyre Puncture Alignment','Car Wash','Denting Painting','Battery Service','Car AC','Driving School','Car Rental','Bike Rental','Towing','Petrol Pump'] },
  { id:'electronics', name:'Mobile Electronics', icon:'📱', color:'#3b82f6', booking:'Repair Book Karo',
    fields:['device','problem','time'], tabs:['booking','job-card','bill','finance'],
    list:['Mobile Repair','Laptop Repair','Computer Repair','CCTV Lagana','Inverter Repair','Watch Repair','Camera Repair','Printer Repair'] },
  { id:'sundarta', name:'Sundarta Shareer', icon:'💇', color:'#ec4899', booking:'Appointment Lo',
    fields:['serviceName','time','person'], tabs:['appointment','rate-list','bill','finance'],
    list:['Salon Ladko Ka','Beauty Parlour','Spa','Massage','Mehndi Wali','Makeup Artist','Tattoo','Gym','Yoga','Dance Class','Tailor Darzi','Dry Clean Laundry'] },
  { id:'sehat', name:'Sehat Wali', icon:'🏥', color:'#06b6d4', booking:'Appointment Lo',
    fields:['patientName','age','problem','time'], tabs:['appointment','patient','report','finance'],
    list:['Clinic','Hospital','Dental Clinic','Eye Clinic','Physiotherapy','Lab Test','X-Ray Ultrasound','Pharmacy','Ayurvedic','Homeopathy','Vet Clinic Janwar','Ambulance','Blood Bank','Nursing Home Care'] },
  { id:'khana', name:'Khana Peena', icon:'🍽️', color:'#ef4444', booking:'Order Karo',
    fields:['item','quantity','address'], tabs:['order','menu','bill','finance'],
    list:['Dhaba Restaurant','Tiffin Service','Catering','Bakery Order','Juice Tea Stall','Halwai Order','Cloud Kitchen','Food Truck'] },
  { id:'padhai', name:'Padhai Wali', icon:'📚', color:'#8b5cf6', booking:'Admission Lo',
    fields:['studentName','className','subject'], tabs:['student','batch','fees','finance'],
    list:['Coaching','School','Computer Class','Spoken English','Music Class','Art Drawing Class','Library','Play School','Tuition Ghar Par','Exam Form CSC'] },
  { id:'office', name:'Kaam Kaaj Office', icon:'🏦', color:'#0f172a', booking:'Kaam Book Karo',
    fields:['kaam','document','time'], tabs:['booking','document','bill','finance'],
    list:['CSC Jan Seva','Photocopy Xerox','Photo Studio','Printing Press','Courier','Logistics Transport','Travel Agent','Ticket Booking','Insurance Agent','Property Dealer','CA Tax Wala','Vakil'] },
  { id:'function', name:'Shaadi Function', icon:'🎉', color:'#eab308', booking:'Date Book Karo',
    fields:['date','jagah','logKitne'], tabs:['booking','calendar','advance','finance'],
    list:['Decoration','Tent House','DJ Sound','Band Baja','Photographer Videographer','Marriage Hall','Banquet','Flower Decoration','Pandit Ji','Makeup Shaadi Ke Liye'] },
  { id:'rental', name:'Kiraya Rental', icon:'🔑', color:'#14b8a6', booking:'Kiraya Book Karo',
    fields:['dateFrom','dateTo','advance'], tabs:['booking','calendar','advance','finance'],
    list:['Car Rental Kiraya','Bike Rental Kiraya','Tent Bartan Rental','Generator Rental','Room PG','Godown Rental','Machine Rental'] },
  { id:'kheti', name:'Kheti Gaon Wali', icon:'🚜', color:'#16a34a', booking:'Book Karo',
    fields:['kaam','jagah','time'], tabs:['booking','kaam','bill','finance'],
    list:['Chakki','Tractor Repair','Tractor Rental','Beej Khad Dukaan','Dairy Collection','Pashu Doctor','Borewell Wala','Thresher Rental','Krishi Yantra Repair','Nursery'] },
  { id:'roz', name:'Roz Marra Chhoti Service', icon:'🧹', color:'#a16207', booking:'Bulao',
    fields:['kaam','address','time'], tabs:['booking','kaam','bill','finance'],
    list:['Mochi','Chabi Wala Locksmith','Bartan Kalai','Raddi Wala','Kabadi','Safai Wala','Mali Gardener','Security Guard Agency','Pani Tanker','Gas Cylinder Delivery'] },
  { id:'anya', name:'Anya / Other Service', icon:'🛠️', color:'#475569', booking:'Book Karo',
    fields:['kaam','address','time'], tabs:['booking','kaam','bill','finance'],
    list:['Other Service','General Mistri','Majdoor Labour','Khana Banane Wali Bai','Bartan Dhone Wali','Baccha Sambhalne Wali','Buzurg Dekhbhal','Driver Kiraye Par','Saman Dhone Wala Thela','E-Rickshaw Booking','Auto Rickshaw Booking','Bus Booking','JCB Machine','Crane Service','Lift Repair','Solar Panel Lagana','CCTV Camera Wala','Net WiFi Lagana','DTH Dish Lagana','Furniture Repair','Sofa Repair','Almari Repair','Lohe Ka Gate Grill','Aluminium Ka Kaam','Pathar Marble Mistri'] }
];

window.SERVICE_WORKER = [
  'Plumber','Electrician','Carpenter Badhai','Painter','Raj Mistri','Welder',
  'Mehndi Wali','Makeup Artist','Tailor Darzi','Pandit Ji','Mochi',
  'Chabi Wala Locksmith','Mali Gardener','Safai Wala','Borewell Wala',
  'General Mistri','Majdoor Labour','Khana Banane Wali Bai','Bartan Dhone Wali',
  'Baccha Sambhalne Wali','Buzurg Dekhbhal','Driver Kiraye Par',
  'Furniture Repair','Sofa Repair','Pathar Marble Mistri'
];

function serviceIdBanao(name){
  return name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}

window.SERVICE_MAP = [];
window.SERVICE_CATEGORIES.forEach(function(cat){
  cat.list.forEach(function(name, i){
    var id = serviceIdBanao(name);
    var worker = window.SERVICE_WORKER.includes(name);
    window.SERVICE_MAP.push({
      id: id,
      name: name,
      category: cat.id,
      categoryName: cat.name,
      icon: cat.icon,
      color: cat.color,
      layout: ['card','list','banner'][i % 3],
      bookingLabel: cat.booking,
      fields: cat.fields,
      tabs: cat.tabs,
      worker: worker,
      type: worker ? 'worker' : 'shop',
      dashboard: '/service/dashboard.html?type=' + id,
      customerView: '/service/customer-view.html?type=' + id
    });
  });
});

window.serviceDhundo = function(id){
  return window.SERVICE_MAP.find(function(s){ return s.id === id; }) || null;
};

window.serviceCategoryDhundo = function(id){
  return window.SERVICE_CATEGORIES.find(function(c){ return c.id === id; }) || null;
};

console.log('Total Service:', window.SERVICE_MAP.length);