pub struct Model {
}

impl Model {
}


pub mod entities {
    use std::rc::Rc;
    use std::cell::RefCell;

    pub type CustomerPtr = Rc<RefCell<CustomerData>>;
        
    pub struct CustomerData {
        pub iid: i64,
        pub age: i32,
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

    #[derive(PartialOrd, Ord, PartialEq, Eq)]
    pub struct CustomerByAgeKey {
        pub age: i32,
        pub iid: i64,
    }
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
