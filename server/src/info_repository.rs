use mongodb::bson::doc;
use mongodb::{Collection, Database};

use crate::models::InfoDocument;

const COLLECTION_NAME: &str = "infos";

#[derive(Debug, Clone)]
pub struct InfoRepository {
    collection: Collection<InfoDocument>,
}

impl InfoRepository {
    pub fn new(database: &Database) -> Self {
        Self {
            collection: database.collection(COLLECTION_NAME),
        }
    }

    pub async fn find_value(&self, key: &str) -> Result<Option<String>, mongodb::error::Error> {
        let filter = doc! { "key": key };
        let document = self.collection.find_one(filter).await?;
        Ok(document.map(|entry| entry.value))
    }
}
