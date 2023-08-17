use std::rc::Rc;
use std::cell::RefCell;

pub struct Model {
    model: ModelPtr,
}

impl Model {
    fn entities(&self) -> Entities {
        Entities {
            model: self.model.clone(),
            entities: self.model.borrow().entities.clone(),
        }
    }
}

pub type ModelPtr = Rc<RefCell<ModelData>>;

pub struct ModelData {
    entities: EntitiesPtr,
}




pub struct Entities {
    model: ModelPtr,
    entities: EntitiesPtr,
}

impl Entities {
}

pub type EntitiesPtr = Rc<RefCell<EntitiesData>>;

pub struct EntitiesData {
}




pub type CustomerPtr = Rc<RefCell<CustomerData>>;

#[derive(Copy, Clone)]
pub struct CustomerData {
    pub iid: i64,
    pub age: i32,
}

pub struct CustomerConstructProps {
    pub age: i32,
}

pub struct CustomerEntities {
    _by_age: CustomerByAge,
}

impl CustomerEntities {
    pub fn add(&mut self, props: CustomerConstructProps) -> CustomerPtr {
        let data = CustomerData {
            age: props.age,
            iid: 103,
        };
        let entity: CustomerPtr = Rc::new(RefCell::new(data));
        let key = CustomerByAge::to_key(&data);
        self._by_age.add(entity.clone(), key);
        entity
    }
}



pub struct CustomerByAge {
    pub entities: Vec<CustomerByAgeEntry>
}

impl CustomerByAge {
    pub fn to_key(entity: &CustomerData) -> CustomerByAgeKey {
        CustomerByAgeKey {
            iid: entity.iid,
            age: entity.age,
        }
    }

    pub fn add(&mut self, entity: CustomerPtr, key: CustomerByAgeKey) {
        let ix = self.insertion_point(key);
        let entry = CustomerByAgeEntry {
            key: key,
            entity: entity,
        };
        self.entities.insert(ix, entry)
    }
    /*
    pub fn remove(&mut self, entity: CustomerPtr, key: CustomerByAgeKey) {
    let ix = self.insertion_point(key);
}

    pub fn key_changed(&mut self, entity: CustomerPtr, old_key: CustomerByAgeKey, new_key: CustomerByAgeKey) {
    let old_ix = self.insertion_point(old_key);
    let new_ix = self.insertion_point(new_key);
}
     */

    pub fn insertion_point(&self, key: CustomerByAgeKey) -> usize {
        10
    }
}

pub struct CustomerByAgeEntry {
    pub key: CustomerByAgeKey,
    pub entity: CustomerPtr,
}

impl PartialOrd for CustomerByAgeEntry {
    fn partial_cmp(&self, other: &CustomerByAgeEntry) -> Option<std::cmp::Ordering> {
        self.key.partial_cmp(&other.key)
    }
}

impl Ord for CustomerByAgeEntry {
    fn cmp(&self, other: &CustomerByAgeEntry) -> std::cmp::Ordering {
        self.key.cmp(&other.key)
    }
}

impl PartialEq for CustomerByAgeEntry {
    fn eq(&self, other: &CustomerByAgeEntry) -> bool {
        self.key.eq(&other.key)
    }
}

impl Eq for CustomerByAgeEntry {
}

#[derive(PartialOrd, Ord, PartialEq, Eq, Copy, Clone)]
pub struct CustomerByAgeKey {
    pub age: i32,
    pub iid: i64,
}


// pub mod entities {
//     use sales::Domain as sales_Domain;
    
//     #[allow(non_snake_case)]
//     pub struct Domain {
//         pub sales: sales_Domain,
//     }

//     pub mod sales {
//         use std::rc::Rc;
//         use std::cell::RefCell;
//         use super::super::Model;

//         #[allow(non_snake_case)]
//         pub struct Domain {
//             pub Customer: CustomerEntities
//         }

//         pub struct Customer {
//             model: Rc<RefCell<Model>>,
//             data: Rc<RefCell<CustomerData>>
//         }

//         impl Customer {
//             pub fn age(&self) -> i32 {
//                 self.data.borrow().age
//             }

//             pub fn set_age(&self, val: i32) -> () {
//                 self.data.borrow_mut().age = val
//             }
//         }

//         pub struct CustomerData {
//             pub age: i32
//         }

//         pub struct CustomerCreateProps {
//             pub age: i32
//         }

//         pub struct CustomerEntities {
//         }

//         impl CustomerEntities {
//         }

//         pub struct CustomerEntitiesData {
//         }
//     }
// }
