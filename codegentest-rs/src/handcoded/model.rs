use super::entities::user;

pub struct Model<'a> {
    entities: ModelEntities<'a>,
}

pub struct ModelEntities<'a> {
    user: user::UserEntities<'a>,
}
