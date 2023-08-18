use std::rc::Rc;
use std::cell::RefCell;

//--------------------------------------------------
pub struct ModelData {
    entities: EntitiesData,
}

pub struct Model {
    model: ModelPtr,
}

impl Model {
    pub fn entities(&self) -> Entities {
        Entities {
            model: self.model.clone(),
        }
    }
}

pub type ModelPtr = Rc<RefCell<ModelData>>;


//--------------------------------------------------
pub struct EntitiesData {
    customer: CustomerEntitiesData
}

pub struct Entities {
    model: ModelPtr,
}

impl Entities {
    pub fn customer(&self) -> CustomerEntities {
        CustomerEntities {
            model: self.model.clone(),
        }
    }
}

//--------------------------------------------------
pub struct CustomerEntitiesData {
    by_age: CustomerByAgeData,
}

pub struct CustomerEntities {
    model: ModelPtr,
}

impl CustomerEntities {
    pub fn by_age(&self) -> CustomerByAge {
        CustomerByAge {
            //model: self.model.clone(),
        }
    }

    pub fn add(&mut self, props: CustomerConstructProps) -> CustomerPtr {
        let data = CustomerData {
            age: props.age,
            iid: 103,
        };
        let entity: CustomerPtr = Rc::new(RefCell::new(data));
        let key = CustomerByAgeData::to_key(&data);
        let mut model = self.model.borrow_mut();
        {
            let index = &mut model.entities.customer.by_age;
            index.add(entity.clone(), key);
        }
        entity
    }
}

//--------------------------------------------------

pub struct CustomerByAgeData {
    entities: Vec<CustomerByAgeEntry>
}

impl CustomerByAgeData {
    pub fn add(&mut self, entity: CustomerPtr, key: CustomerByAgeKey) {
        let ix = self.insertion_point(key);
        let entry = CustomerByAgeEntry {
            key: key,
            entity: entity,
        };
        self.entities.insert(ix, entry)
    }

    pub fn insertion_point(&self, _key: CustomerByAgeKey) -> usize {
        10
    }

    pub fn to_key(entity: &CustomerData) -> CustomerByAgeKey {
        CustomerByAgeKey {
            iid: entity.iid,
            age: entity.age,
        }
    }
}

pub struct CustomerByAge {
    //model: ModelPtr,
}

impl CustomerByAge {

    // pub fn remove(&mut self, entity: CustomerPtr, key: CustomerByAgeKey) {
    //     let ix = self.insertion_point(key);
    // }

    // pub fn key_changed(&mut self, entity: CustomerPtr, old_key: CustomerByAgeKey, new_key: CustomerByAgeKey) {
    //     let old_ix = self.insertion_point(old_key);
    //     let new_ix = self.insertion_point(new_key);
    // }

    // pub fn insertion_point(&self, key: CustomerByAgeKey) -> usize {
    //     10
    // }
}

pub struct CustomerByAgeEntry {
    pub key: CustomerByAgeKey,
    pub entity: CustomerPtr,
}

#[derive(PartialOrd, Ord, PartialEq, Eq, Copy, Clone)]
pub struct CustomerByAgeKey {
    pub age: i32,
    pub iid: i64,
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

//--------------------------------------------------

pub type CustomerPtr = Rc<RefCell<CustomerData>>;

#[derive(Copy, Clone)]
pub struct CustomerData {
    pub iid: i64,
    pub age: i32,
}

pub struct CustomerConstructProps {
    pub age: i32,
}

//--------------------------------------------------
