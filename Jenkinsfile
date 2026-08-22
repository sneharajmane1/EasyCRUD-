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

        stage('Build') {
            steps {
                dir('Backend') {
                    sh 'mvn clean package'
                }
            }
        }

        stage('Upload to S3') {
            steps {
                dir('Backend') {
                    sh 'aws s3 cp target/*.jar s3://sneha-jenkins/'
                }
            }
        }
    }
}