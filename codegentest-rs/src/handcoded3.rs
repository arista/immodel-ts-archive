pub struct Model {
    next_ptr: usize,
    entities: [Option<CustomerData>; 256],
}

impl Model {
    pub fn new() -> Model {
        Model {
            next_ptr: 0,
            entities: [None; 256],
        }
    }
    
    pub fn by_index(&self, index: usize) -> Customer {
        Customer {
            index: index,
            model: self,
        }
    }

    pub fn add(&mut self, props: CustomerProps) -> Customer {
        let index = self.next_ptr;
        self.next_ptr += 1;
        self.entities[index] = Some(CustomerData {
            age: props.age,
            weight: props.weight,
            associated: props.associated,
        });
        self.by_index(index)
    }
}

#[derive(Copy, Clone)]
pub struct CustomerData {
    age: i32,
    weight: i32,
    associated: usize,
}

pub struct CustomerProps {
    age: i32,
    weight: i32,
    associated: usize,
}

pub struct Customer<'a> {
    index: usize,
    model: &'a Model,
}

impl<'a> Customer<'a> {
    pub fn age(&self) -> i32 {
        self.entity_data().unwrap().age
    }

    pub fn weight(&self) -> i32 {
        self.entity_data().unwrap().weight
    }

    pub fn associated(&self) -> Customer {
        let val = self.entity_data().unwrap().associated;
        self.model.by_index(val)
    }

    fn entity_data(&self) -> &Option<CustomerData> {
        &self.model.entities[self.index]
    }
}

pub struct CustomerMut<'a> {
    index: usize,
    model_mut: &'a mut Model,
}

impl<'a> CustomerMut<'a> {
    pub fn set_age(&mut self, value: i32) {
        self.entity_data_mut().unwrap().age = value;
    }

    pub fn set_weight(&mut self, value: i32) {
        self.entity_data_mut().unwrap().weight = value;
    }

    fn entity_data_mut(&mut self) -> &mut Option<CustomerData> {
        &mut self.model_mut.entities[self.index]
    }
}

pub fn test_model() {
    let mut model = Model::new();

    model.add(CustomerProps {
        age: 23,
        weight: 45,
        associated: 3,
    });
    model.add(CustomerProps {
        age: 23,
        weight: 45,
        associated: 3,
    });
}
