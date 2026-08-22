pipeline {
    agent {
        label 'worker'
    }

    stages {
        stage('Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/sneharajmane1/EasyCRUD-Project.git'
            }
        }
    }
}